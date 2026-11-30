import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import test from 'node:test';

import { app } from '../../src/app.js';
import { prisma } from '../../src/infrastructure/prisma/prisma.js';

import {
    aiService,
    pdfTextExtractionService,
} from '../../src/infrastructure/container.js';

import { AiServiceError } from '../../src/domain/errors/AiServiceError.js';
import { PdfTextExtractionError } from '../../src/domain/errors/PdfTextExtractionError.js';

let server: Server;
let baseUrl: string;

let ownerToken: string;
let otherUserToken: string;

let resumeId: number;
let docxResumeId: number;

const suffix = randomUUID();

const emails = [
    `feedback-owner-${suffix}@example.com`,
    `feedback-other-${suffix}@example.com`,
];

async function request(
    path: string,
    options?: RequestInit
): Promise<Response> {
    return fetch(`${baseUrl}${path}`, options);
}

function auth(token: string): Record<string, string> {
    return {
        Authorization: `Bearer ${token}`,
    };
}

async function registerUser(
    email: string
): Promise<{ id: number; token: string }> {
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
        user: { id: number };
        sessionToken: string;
    };

    return {
        id: body.user.id,
        token: body.sessionToken,
    };
}

async function uploadResume(
    token: string,
    filename: string,
    blob: Blob
): Promise<number> {
    const form = new FormData();
    form.append('resume', blob, filename);

    const response = await request('/api/resumes', {
        method: 'POST',
        headers: auth(token),
        body: form,
    });

    assert.equal(response.status, 201);

    const body = await response.json() as {
        resume: { id: number };
    };

    return body.resume.id;
}

test.before(async () => {
    server = app.listen(0);
    await once(server, 'listening');

    const address = server.address();

    assert(address && typeof address !== 'string');

    baseUrl = `http://127.0.0.1:${address.port}`;

    const owner = await registerUser(emails[0]!);
    ownerToken = owner.token;

    const otherUser = await registerUser(emails[1]!);
    otherUserToken = otherUser.token;

    const pdf = new Blob(
        ['%PDF-1.4 test resume'],
        { type: 'application/pdf' }
    );

    resumeId = await uploadResume(
        ownerToken,
        'test-resume.pdf',
        pdf
    );

    const docx = new Blob(
        [
            new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
            '[Content_Types].xml word/document.xml',
        ],
        {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        }
    );

    docxResumeId = await uploadResume(
        ownerToken,
        'test-resume.docx',
        docx
    );
});

test.beforeEach(async () => {
    await prisma.resume.update({
        where: { resumeId },
        data: {
            aiFeedback: null,
            aiFeedbackGeneratedAt: null,
        },
    });
});

test.after(async () => {
    try {
        if (resumeId && ownerToken) {
            await request(`/api/resumes/${resumeId}`, {
                method: 'DELETE',
                headers: auth(ownerToken),
            });
        }

        if (docxResumeId && ownerToken) {
            await request(`/api/resumes/${docxResumeId}`, {
                method: 'DELETE',
                headers: auth(ownerToken),
            });
        }

        const users = await prisma.user.findMany({
            where: {
                email: { in: emails },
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

    } finally {
        if (server?.listening) {
            await new Promise<void>((resolve, reject) => {
                server.close(error => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }

        await prisma.$disconnect();
    }
});

test('GET resume feedback rejects unauthenticated requests', async () => {
    const response = await request(
        `/api/resumes/${resumeId}/feedback`
    );

    assert.equal(response.status, 401);

    assert.deepEqual(await response.json(), {
        message: 'Authentication required',
    });
});

test('POST resume feedback rejects unauthenticated requests', async () => {
    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
        }
    );

    assert.equal(response.status, 401);

    assert.deepEqual(await response.json(), {
        message: 'Authentication required',
    });
});

test('GET feedback returns null for an unanalyzed resume', async (t) => {
    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected AI response'
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 200);

    assert.deepEqual(await response.json(), {
        feedback: null,
        generatedAt: null,
    });

    assert.equal(aiMock.mock.callCount(), 0);
});

test('GET feedback returns previously saved feedback', async (t) => {
    const generatedAt = new Date('2026-11-25T12:00:00Z');
    const feedback = 'Consider adding measurable achievements.';

    await prisma.resume.update({
        where: { resumeId },
        data: {
            aiFeedback: feedback,
            aiFeedbackGeneratedAt: generatedAt,
        },
    });

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected AI response'
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 200);

    assert.deepEqual(await response.json(), {
        feedback,
        generatedAt: generatedAt.toISOString(),
    });

    assert.equal(aiMock.mock.callCount(), 0);
});

test('POST feedback generates and persists AI feedback', async (t) => {
    const expectedFeedback =
        'Improve your experience descriptions and add measurable results.';

    const pdfMock = t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => 'Software developer with React experience.'
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => expectedFeedback
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 200);

    const body = await response.json() as {
        feedback: string;
        generatedAt: string;
    };

    assert.equal(body.feedback, expectedFeedback);
    assert.ok(Number.isFinite(Date.parse(body.generatedAt)));

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, expectedFeedback);

    assert.equal(
        savedResume.aiFeedbackGeneratedAt?.toISOString(),
        body.generatedAt
    );

    assert.equal(pdfMock.mock.callCount(), 1);
    assert.equal(aiMock.mock.callCount(), 1);
});

test('POST feedback replaces previously generated feedback', async (t) => {
    const originalFeedback = 'Original resume feedback.';
    const newFeedback = 'Add quantified achievements and relevant skills.';
    const originalDate = new Date('2026-11-25T12:00:00Z');

    await prisma.resume.update({
        where: { resumeId },
        data: {
            aiFeedback: originalFeedback,
            aiFeedbackGeneratedAt: originalDate,
        },
    });

    t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => 'Software developer resume.'
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => newFeedback
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 200);

    const body = await response.json() as {
        feedback: string;
        generatedAt: string;
    };

    assert.equal(body.feedback, newFeedback);
    assert.notEqual(body.feedback, originalFeedback);

    assert.ok(
        Date.parse(body.generatedAt) > originalDate.getTime()
    );

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, newFeedback);

    assert.equal(
        savedResume.aiFeedbackGeneratedAt?.toISOString(),
        body.generatedAt
    );

    assert.equal(aiMock.mock.callCount(), 1);
});

test('POST feedback returns 502 when Gemini is unavailable', async (t) => {
    t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => 'Software developer resume.'
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => {
            throw new AiServiceError(
                'The AI service is temporarily unavailable.'
            );
        }
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 502);

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, null);
    assert.equal(savedResume.aiFeedbackGeneratedAt, null);
    assert.equal(aiMock.mock.callCount(), 1);
});

test('failed regeneration preserves existing feedback', async (t) => {
    const originalFeedback = 'Previously generated feedback.';
    const originalDate = new Date('2026-11-25T12:00:00Z');

    await prisma.resume.update({
        where: { resumeId },
        data: {
            aiFeedback: originalFeedback,
            aiFeedbackGeneratedAt: originalDate,
        },
    });

    t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => 'Software developer resume.'
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => {
            throw new AiServiceError(
                'This model is currently experiencing high demand.'
            );
        }
    );

    const regenerateResponse = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(regenerateResponse.status, 502);

    const getResponse = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            headers: auth(ownerToken),
        }
    );

    assert.equal(getResponse.status, 200);

    assert.deepEqual(await getResponse.json(), {
        feedback: originalFeedback,
        generatedAt: originalDate.toISOString(),
    });

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, originalFeedback);

    assert.equal(
        savedResume.aiFeedbackGeneratedAt?.toISOString(),
        originalDate.toISOString()
    );

    assert.equal(aiMock.mock.callCount(), 1);
});

test('GET feedback rejects access to another user\'s resume', async () => {
    await prisma.resume.update({
        where: { resumeId },
        data: {
            aiFeedback: 'Private resume feedback.',
            aiFeedbackGeneratedAt: new Date(),
        },
    });

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            headers: auth(otherUserToken),
        }
    );

    assert.equal(response.status, 404);

    const body = await response.json() as {
        feedback?: string;
    };

    assert.equal(body.feedback, undefined);
});

test('POST feedback rejects generation for another user\'s resume', async (t) => {
    const pdfMock = t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => 'Unexpected extracted text'
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected AI feedback'
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(otherUserToken),
        }
    );

    assert.equal(response.status, 404);
    assert.equal(pdfMock.mock.callCount(), 0);
    assert.equal(aiMock.mock.callCount(), 0);

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, null);
    assert.equal(savedResume.aiFeedbackGeneratedAt, null);
});

test('feedback endpoints reject invalid resume IDs', async (t) => {
    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected feedback'
    );

    for (const method of ['GET', 'POST']) {
        for (const invalidId of ['abc', '-1', '0', '1.5']) {
            const response = await request(
                `/api/resumes/${invalidId}/feedback`,
                {
                    method,
                    headers: auth(ownerToken),
                }
            );

            assert.equal(
                response.status,
                400,
                `${method} should reject resume ID ${invalidId}`
            );
        }
    }

    assert.equal(aiMock.mock.callCount(), 0);
});

test('feedback endpoints return 404 for nonexistent resumes', async (t) => {
    const missingResumeId = 2147483647;

    const existing = await prisma.resume.findUnique({
        where: { resumeId: missingResumeId },
    });

    assert.equal(existing, null);

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected feedback'
    );

    for (const method of ['GET', 'POST']) {
        const response = await request(
            `/api/resumes/${missingResumeId}/feedback`,
            {
                method,
                headers: auth(ownerToken),
            }
        );

        assert.equal(response.status, 404);
    }

    assert.equal(aiMock.mock.callCount(), 0);
});

test('POST feedback rejects non-PDF resumes', async (t) => {
    const pdfMock = t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => 'Unexpected extracted text'
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected feedback'
    );

    const response = await request(
        `/api/resumes/${docxResumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 422);
    assert.equal(pdfMock.mock.callCount(), 0);
    assert.equal(aiMock.mock.callCount(), 0);

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId: docxResumeId },
    });

    assert.equal(savedResume.aiFeedback, null);
    assert.equal(savedResume.aiFeedbackGeneratedAt, null);
});

test('POST feedback rejects PDFs with no readable text', async (t) => {
    const pdfMock = t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => '   '
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected feedback'
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 422);
    assert.equal(pdfMock.mock.callCount(), 1);
    assert.equal(aiMock.mock.callCount(), 0);

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, null);
    assert.equal(savedResume.aiFeedbackGeneratedAt, null);
});

test('POST feedback handles PDF extraction failures', async (t) => {
    const pdfMock = t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => {
            throw new PdfTextExtractionError();
        }
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => 'Unexpected feedback'
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 422);
    assert.equal(pdfMock.mock.callCount(), 1);
    assert.equal(aiMock.mock.callCount(), 0);

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, null);
    assert.equal(savedResume.aiFeedbackGeneratedAt, null);
});

test('POST feedback rejects empty AI responses', async (t) => {
    t.mock.method(
        pdfTextExtractionService,
        'extractText',
        async () => 'Software developer resume.'
    );

    const aiMock = t.mock.method(
        aiService,
        'generateText',
        async () => '   '
    );

    const response = await request(
        `/api/resumes/${resumeId}/feedback`,
        {
            method: 'POST',
            headers: auth(ownerToken),
        }
    );

    assert.equal(response.status, 502);
    assert.equal(aiMock.mock.callCount(), 1);

    const savedResume = await prisma.resume.findUniqueOrThrow({
        where: { resumeId },
    });

    assert.equal(savedResume.aiFeedback, null);
    assert.equal(savedResume.aiFeedbackGeneratedAt, null);
});