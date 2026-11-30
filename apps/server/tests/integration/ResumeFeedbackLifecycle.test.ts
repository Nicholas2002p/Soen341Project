import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import test from 'node:test';

import { app } from '../../src/app.js';
import { prisma } from '../../src/infrastructure/prisma/prisma.js';
import { aiService } from '../../src/infrastructure/container.js';
import { AiServiceError } from '../../src/domain/errors/AiServiceError.js';

interface FeedbackResponse {
    feedback: string | null;
    generatedAt: string | null;
}

let server: Server;
let baseUrl: string;

async function request(path: string, options?: RequestInit): Promise<Response> {
    return fetch(`${baseUrl}${path}`, options);
}

function auth(token: string): Record<string, string> {
    return {
        Authorization: `Bearer ${token}`,
    };
}

async function registerUser(email: string): Promise<string> {
    const response = await request('/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-Proto': 'https',
        },
        body: JSON.stringify({
            email,
            password: 'CorrectHorseBatteryStaple1!',
        }),
    });

    assert.equal(response.status, 201);

    const body = await response.json() as {
        sessionToken: string;
    };

    return body.sessionToken;
}

//NOTE - Creates a minimal valid pdf for testing purposes 
// Based on https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/pdfreference1.4.pdf pp. 760-762
function createPdf(): string {
    //NOTE - The PDF content
    const content = [
        'BT',
        '/F1 12 Tf',
        '50 750 Td',
        '(Software developer with React and TypeScript experience.) Tj',
        'ET',
    ].join('\n');

    //NOTE - the PDF structure
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    ];

    //NOTE - Initializing
    let pdf = '%PDF-1.4\n';

    const offsets: number[] = [0];

    //NOTE - Actually appends the objects onto the PDF 
    objects.forEach((object, index) => {
        offsets.push(Buffer.byteLength(pdf));

        pdf += `${index + 1} 0 obj\n`;
        pdf += `${object}\n`;
        pdf += 'endobj\n';
    });

    //NOTE - generate other necessary objects (cross reference table and trailer)
    const xrefOffset = Buffer.byteLength(pdf);

    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';

    for (const offset of offsets.slice(1)) {
        pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
    }

    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
    pdf += `startxref\n${xrefOffset}\n%%EOF\n`;

    return pdf;
}

test.before(async () => {
    server = app.listen(0);

    await once(server, 'listening');

    const address = server.address();

    assert(address && typeof address !== 'string');

    baseUrl = `http://127.0.0.1:${address.port}`;
});

test.after(async () => {
    try {
        if (server?.listening) {
            await new Promise<void>((resolve, reject) => {
                server.close(error => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }
    } finally {
        await prisma.$disconnect();
    }
});

test('AI resume feedback lifecycle works through HTTP API, PDF extraction, database and file storage', async (t) => {
    const suffix = randomUUID();

    const ownerEmail = `feedback-owner-${suffix}@example.com`;
    const otherEmail = `feedback-other-${suffix}@example.com`;

    let ownerToken: string | undefined;
    let resumeId: number | undefined;

    let aiResponse = 'Add measurable achievements to your experience section.';
    let aiShouldFail = false;

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async (prompt: string) => {
            assert.match(
                prompt,
                /Software developer with React and TypeScript experience/
            );

            if (aiShouldFail) {
                throw new AiServiceError(
                    'The Gemini API is temporarily unavailable.'
                );
            }

            return aiResponse;
        }
    );

    try {
        ownerToken = await registerUser(ownerEmail);

        const otherToken = await registerUser(otherEmail);

        const ownerAuth = auth(ownerToken);
        const otherAuth = auth(otherToken);

        const form = new FormData();

        form.append(
            'resume',
            new Blob(
                [createPdf()],
                { type: 'application/pdf' }
            ),
            'integration-resume.pdf'
        );

        const uploadResponse = await request('/api/resumes', {
            method: 'POST',
            headers: ownerAuth,
            body: form,
        });

        assert.equal(
            uploadResponse.status,
            201,
            await uploadResponse.clone().text()
        );

        const uploadBody = await uploadResponse.json() as {
            resume: {
                id: number;
                fileName: string;
                fileType: string;
            };
        };

        resumeId = uploadBody.resume.id;

        assert.equal(
            uploadBody.resume.fileName,
            'integration-resume.pdf'
        );

        assert.equal(uploadBody.resume.fileType, 'pdf');

        const feedbackPath = `/api/resumes/${resumeId}/feedback`;

        const initialResponse = await request(feedbackPath, {
            headers: ownerAuth,
        });

        assert.equal(initialResponse.status, 200);

        assert.deepEqual(await initialResponse.json(), {
            feedback: null,
            generatedAt: null,
        });

        assert.equal(aiMock.mock.callCount(), 0);

        const generateResponse = await request(feedbackPath, {
            method: 'POST',
            headers: ownerAuth,
        });

        assert.equal(
            generateResponse.status,
            200,
            await generateResponse.clone().text()
        );

        const originalFeedback =
            await generateResponse.json() as FeedbackResponse;

        assert.equal(originalFeedback.feedback, aiResponse);

        assert.ok(originalFeedback.generatedAt);

        assert.ok(
            Number.isFinite(
                Date.parse(originalFeedback.generatedAt)
            )
        );

        assert.equal(aiMock.mock.callCount(), 1);

        const savedResume = await prisma.resume.findUniqueOrThrow({
            where: { resumeId },
        });

        assert.equal(
            savedResume.aiFeedback,
            originalFeedback.feedback
        );

        assert.equal(
            savedResume.aiFeedbackGeneratedAt?.toISOString(),
            originalFeedback.generatedAt
        );

        const refreshedResponse = await request(feedbackPath, {
            headers: ownerAuth,
        });

        assert.equal(refreshedResponse.status, 200);

        assert.deepEqual(
            await refreshedResponse.json(),
            originalFeedback
        );

        assert.equal(aiMock.mock.callCount(), 1);

        const newOwnerToken = await registerOrLogin(ownerEmail);

        const newOwnerAuth = auth(newOwnerToken);

        const newSessionResponse = await request(feedbackPath, {
            headers: newOwnerAuth,
        });

        assert.equal(newSessionResponse.status, 200);

        assert.deepEqual(
            await newSessionResponse.json(),
            originalFeedback
        );

        assert.equal(aiMock.mock.callCount(), 1);

        const unauthorizedGetResponse = await request(feedbackPath, {
            headers: otherAuth,
        });

        assert.equal(unauthorizedGetResponse.status, 404);

        const unauthorizedPostResponse = await request(feedbackPath, {
            method: 'POST',
            headers: otherAuth,
        });

        assert.equal(unauthorizedPostResponse.status, 404);

        assert.equal(aiMock.mock.callCount(), 1);

        aiResponse =
            'Include relevant keywords and quantify project achievements.';

        const regenerateResponse = await request(feedbackPath, {
            method: 'POST',
            headers: newOwnerAuth,
        });

        assert.equal(
            regenerateResponse.status,
            200,
            await regenerateResponse.clone().text()
        );

        const regeneratedFeedback =
            await regenerateResponse.json() as FeedbackResponse;

        assert.equal(
            regeneratedFeedback.feedback,
            aiResponse
        );

        assert.notEqual(
            regeneratedFeedback.feedback,
            originalFeedback.feedback
        );

        assert.ok(regeneratedFeedback.generatedAt);

        assert.ok(
            Date.parse(regeneratedFeedback.generatedAt) >=
            Date.parse(originalFeedback.generatedAt)
        );

        assert.equal(aiMock.mock.callCount(), 2);

        const updatedResume = await prisma.resume.findUniqueOrThrow({
            where: { resumeId },
        });

        assert.equal(
            updatedResume.aiFeedback,
            regeneratedFeedback.feedback
        );

        assert.equal(
            updatedResume.aiFeedbackGeneratedAt?.toISOString(),
            regeneratedFeedback.generatedAt
        );

        aiShouldFail = true;

        const failedRegenerationResponse = await request(feedbackPath, {
            method: 'POST',
            headers: newOwnerAuth,
        });

        assert.equal(failedRegenerationResponse.status, 502);

        assert.equal(aiMock.mock.callCount(), 3);

        const preservedFeedbackResponse = await request(feedbackPath, {
            headers: newOwnerAuth,
        });

        assert.equal(preservedFeedbackResponse.status, 200);

        assert.deepEqual(
            await preservedFeedbackResponse.json(),
            regeneratedFeedback
        );

        const preservedResume = await prisma.resume.findUniqueOrThrow({
            where: { resumeId },
        });

        assert.equal(
            preservedResume.aiFeedback,
            regeneratedFeedback.feedback
        );

        assert.equal(
            preservedResume.aiFeedbackGeneratedAt?.toISOString(),
            regeneratedFeedback.generatedAt
        );

        assert.equal(aiMock.mock.callCount(), 3);

        const deleteResponse = await request(`/api/resumes/${resumeId}`, {
            method: 'DELETE',
            headers: newOwnerAuth,
        });

        assert.equal(deleteResponse.status, 204);

        const deletedResume = await prisma.resume.findUnique({
            where: { resumeId },
        });

        assert.equal(deletedResume, null);

        const deletedFeedbackResponse = await request(feedbackPath, {
            headers: newOwnerAuth,
        });

        assert.equal(deletedFeedbackResponse.status, 404);

        assert.equal(aiMock.mock.callCount(), 3);

        resumeId = undefined;

    } finally {
        if (resumeId && ownerToken) {
            await request(`/api/resumes/${resumeId}`, {
                method: 'DELETE',
                headers: auth(ownerToken),
            });
        }

        const users = await prisma.user.findMany({
            where: {
                email: {
                    in: [ownerEmail, otherEmail],
                },
            },
        });

        const userIds = users.map(user => user.userId);

        await prisma.resume.deleteMany({
            where: { userId: { in: userIds } },
        });

        await prisma.profile.deleteMany({
            where: { userId: { in: userIds } },
        });

        await prisma.session.deleteMany({
            where: { userId: { in: userIds } },
        });

        await prisma.salt.deleteMany({
            where: { userId: { in: userIds } },
        });

        await prisma.user.deleteMany({
            where: { userId: { in: userIds } },
        });
    }
});

async function registerOrLogin(email: string): Promise<string> {
    const response = await request('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-Proto': 'https',
        },
        body: JSON.stringify({
            email,
            password: 'CorrectHorseBatteryStaple1!',
        }),
    });

    assert.equal(response.status, 200);

    const body = await response.json() as {
        sessionToken: string;
    };

    return body.sessionToken;
}