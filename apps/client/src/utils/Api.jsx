import { getApiUrl } from "./apiConfig";

/**
 * Registers a user 
 * @param {*} fname 
 * @param {*} lname 
 * @param {*} email 
 * @param {*} password 
 * @param {*} setErrorMessage 
 * @param {*} setToken 
 * @param {*} token 
 */
export async function RegisterApi(fname, lname, email, password, setErrorMessage, setToken, role, setUser) {
    try {
        const response = await fetch(getApiUrl("/api/auth/register"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password, role }),
        });

        const data = await response.json();
        if (!response.ok) {
            setErrorMessage("Error Message:", data.message);
            return false;
        }
        setToken(data.sessionToken);
        setUser(data.user);
        return await CreateProfileApi(fname, lname, setErrorMessage, data.sessionToken);

    } catch (error) {
        console.error(error);
    }
}

/**
 *  send email and password and set token in context
 * @param {*} email 
 * @param {*} password 
 * @param {*} setErrorMessage 
 * @param {*} setToken 
 * @returns true if response ok
 */
export async function LogInApi(email, password, setErrorMessage, setToken, setUser) {
    try {
        const response = await fetch(getApiUrl("/api/auth/login"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password }),
        });

        const data = await response.json();
        if (!response.ok) {
            setErrorMessage("Error password or email incorrect");
            return false;
        }

        setToken(data.sessionToken);
        setUser(data.user);

        return true;
    } catch (error) {
        console.error(error);
    }
}
/**
 * sends the Google credential to the server and sets token in context
 * the server creates the user and profile on the first Google login
 * @param {*} credential
 * @param {*} setErrorMessage
 * @param {*} setToken
 * @param {*} setUser
 * @param {*} role - "jobseeker" or "recruiter", only used the first time this Google account logs in
 * @returns true if response ok
 */
export async function GoogleLogInApi(credential, setErrorMessage, setToken, setUser, role) {
    try {
        const response = await fetch(getApiUrl("/api/auth/google"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ token: credential, role }),
        });

        const data = await response.json();
        if (!response.ok) {
            setErrorMessage("Google sign-in failed. Please try again.");
            return false;
        }

        setToken(data.sessionToken);
        setUser(data.user);

        return true;
    } catch (error) {
        console.error(error);
        setErrorMessage("Sign-in failed. Make sure the server is running.");
        return false;
    }
}

/**
 * logs out the user on the server by deleting the session
 * @param {*} token
 */
export async function LogOutApi(token) {
    try {
        const response = await fetch(getApiUrl("/api/auth/logout"), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            console.error("Logout failed:", data.message ?? response.status);
            return false;
        }

        return true;
    } catch (error) {
        console.error(error);
        return false;
    }
}

/**
 * Gets the user that owns the session token, used to restore the session after a page refresh
 * @param {*} token - the saved session token
 * @returns the user, null if the session is no longer valid, or undefined if the server could not be reached
 */
export async function GetCurrentUserApi(token) {
    try {
        const response = await fetch(getApiUrl("/api/auth/me"), {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        // 401 means the session expired or was removed
        if (response.status === 401) {
            return null;
        }

        // Any other error (server starting, crash): keep the session and try again later
        if (!response.ok) {
            return undefined;
        }

        const data = await response.json();
        return data.user ?? null;
    } catch (error) {
        console.error(error);
        // The server could not be reached: keep the session and try again later
        return undefined;
    }
}
/**
 * Creates a bar minimum profile for the user
 * need to implement a way to delete User if profile creation fails
 * @param {*} fname 
 * @param {*} lname 
 * @param {*} setErrorMessage 
 * @param {*} token 
 */
export async function CreateProfileApi(fname, lname, setErrorMessage, token) {
    try {
        const response = await fetch(getApiUrl("/api/auth/profile"), {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                firstName: fname,
                lastName: lname,
            })
        });
        const data = await response.json();
        if (!response.ok) {
            setErrorMessage("Error Message:", data.message);
            return false;
        }
        return true;
    } catch (error) {
        console.error(error);
    }

}
/**
 * NOT COMPLETE idea is to make an update profile and have fields be optional
 * phone has to be in 111-111-1111 format
 * profileIMG needs to be a url?
 * @param {*} fname 
 * @param {*} lname 
 * @param {*} mname 
 * @param {*} phone 
 * @param {*} bio 
 * @param {*} location 
 * @param {*} profileImg 
 * @param {*} setErrorMessage 
 * @param {*} token 
 */
export async function UpdateProfileApi(fname, lname, phone, bio, location, setErrorMessage, token) {
    try {
        const response = await fetch(getApiUrl("/api/auth/profile"), {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                firstName: fname,
                middleName: "",
                lastName: lname,
                phone: phone,
                bio: bio,
                location: location
            }),
        });

        const data = await response.json();
        if (!response.ok) {
            setErrorMessage("Error Message:", data.message);
            return false;
        }
        return true;
    } catch (error) {
        console.error(error);
    }
}

export async function UpdateProfileImageApi(file, setErrorMessage, token) {
    const formData = new FormData();
    formData.append('profilePicture', file);

    try {
        const response = await fetch(getApiUrl("/api/auth/profile/picture"), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: formData
        });
        const data = await response.json();

        if (!response.ok) {
            setErrorMessage(data.message ?? "Unable to upload profile picture.");
            return null;
        }

        return data.profile;
    } catch (error) {
        console.error(error);
        setErrorMessage("Unable to upload profile picture.");
        return null;
    }
}

/**
 * gets data for profile
 * @param {*} token 
 * @returns profile data
 */
export async function GetProfileApi(token) {
    try {
        const response = await fetch(getApiUrl("/api/auth/profile"), {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        });
        const data = await response.json();
        if (!response.ok) {
            console.error(data.message);
            return false;
        }
        return data;
    } catch (error) {
        console.error(error);
    }
}

/**
 * gets jobs base on filter options
 * @param {*} filterField 
 * @param {*} sortBy 
 * @param {*} searchQuery 
 * @param {*} token 
 * @returns all jobs that match filter and are not past deadline
 */
export async function JobFilter(filterField, searchQuery) {

    try {
        const response = await fetch(
            getApiUrl(`/api/jobs?available=true&${filterField}=${encodeURIComponent(searchQuery)}`),
            {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            }
        );

        if (!response.ok) {
            return [];
        }
        const data = await response.json();
        return data.jobs;
    } catch (error) {
        console.error("Error filtering jobs:", error);
        return [];
    }
};

/**
 *  gets all jobs that are available
 * @returns all jobs that are not past deadline
 */
export async function GetJobsApi() {
    try {
        const response = await fetch(
            getApiUrl("/api/jobs/available"),
            {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            }
        );

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        return data.jobs;
    } catch (error) {
        console.error("Error filtering jobs:", error);
        return [];
    }
}

/**
 *  gets  job base on id
 * @returns job with that id
 */
export async function GetJobApi(jobId) {
    try {
        const response = await fetch(
            getApiUrl(`/api/jobs/${jobId}`),
            {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            }
        );
        if (!response.ok) {
            return [];
        }
        const data = await response.json();
        return data.job;
    } catch (error) {
        console.error("Error filtering jobs:", error);
        return [];
    }
}

/**
 * uploads a resume file (pdf, doc or docx, 5 MB max)
 * @param {*} file
 * @param {*} setErrorMessage
 * @param {*} token
 * @returns the uploaded resume, or null if it failed
 */
export async function UploadResumeApi(file, setErrorMessage, token) {
    const formData = new FormData();
    formData.append("resume", file);

    try {
        const response = await fetch(getApiUrl("/api/resumes"), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });
        const data = await response.json();

        if (!response.ok) {
            setErrorMessage(data.message ?? "Unable to upload resume.");
            return null;
        }

        return data.resume;
    } catch (error) {
        console.error(error);
        setErrorMessage("Unable to upload resume.");
        return null;
    }
}

/**
 * gets all the resumes of the logged in user
 * @param {*} setErrorMessage
 * @param {*} token
 * @returns a list of resumes (empty list if it failed)
 */
export async function GetResumesApi(setErrorMessage, token) {
    try {
        const response = await fetch(getApiUrl("/api/resumes"), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
        const data = await response.json();

        if (!response.ok) {
            setErrorMessage(data.message ?? "Unable to load resumes.");
            return [];
        }

        return data.resumes;
    } catch (error) {
        console.error(error);
        setErrorMessage("Unable to load resumes.");
        return [];
    }
}

/**
 * downloads a resume file
 * a simple link can't send the Authorization header, so the file is fetched first
 * @param {*} resume
 * @param {*} setErrorMessage
 * @param {*} token
 * @returns true if the download started
 */
export async function DownloadResumeApi(resume, setErrorMessage, token) {
    try {
        const response = await fetch(getApiUrl(`/api/resumes/${resume.id}/file`), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            setErrorMessage(data.message ?? "Unable to download resume.");
            return false;
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = resume.fileName;
        link.click();
        URL.revokeObjectURL(url);

        return true;
    } catch (error) {
        console.error(error);
        setErrorMessage("Unable to download resume.");
        return false;
    }
}

/**
 * gets a resume file and returns a temporary URL to display it in the page
 * the URL must be freed with URL.revokeObjectURL when it's not needed anymore
 * @param {*} resumeId
 * @param {*} setErrorMessage
 * @param {*} token
 * @returns a temporary URL for the file, or null if it failed
 */
export async function GetResumeFileUrlApi(resumeId, setErrorMessage, token) {
    try {
        const response = await fetch(getApiUrl(`/api/resumes/${resumeId}/file`), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            setErrorMessage(data.message ?? "Unable to load resume.");
            return null;
        }

        const blob = await response.blob();
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error(error);
        setErrorMessage("Unable to load resume.");
        return null;
    }
}

/**
 * deletes a resume
 * @param {*} resumeId
 * @param {*} setErrorMessage
 * @param {*} token
 * @returns true if the resume was deleted
 */
export async function DeleteResumeApi(resumeId, setErrorMessage, token) {
    try {
        const response = await fetch(getApiUrl(`/api/resumes/${resumeId}`), {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            setErrorMessage(data.message ?? "Unable to delete resume.");
            return false;
        }

        return true;
    } catch (error) {
        console.error(error);
        setErrorMessage("Unable to delete resume.");
        return false;
    }
}

/**
 * Retrieves previously saved AI resume feedback.
 *
 * @param {number} resumeId
 * @param {string} token
 * @param {AbortSignal} signal
 * @returns {Promise<string>} a promise that resolves to a object that contains a feedback string and timestamp
 */
export async function GetResumeFeedbackApi(resumeId, token, signal) {
    const response = await fetch(
        getApiUrl(`/api/resumes/${resumeId}/feedback`),
        {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            cache: 'no-store',
            signal,
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message ?? 'Unable to load resume feedback.'
        );
    }

    return data;
}

/**
 * Generates or regenerates AI resume feedback.
 * 
 * @param {number} resumeId 
 * @param {string} token 
 * @param {AbortSignal} signal 
 * @returns {Promise<string>} a promise that resolves to a object that contains a feedback string and timestamp
 */
export async function GenerateResumeFeedbackApi(resumeId, token, signal) {
    const response = await fetch(
        getApiUrl(`/api/resumes/${resumeId}/feedback`),
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
            },
            signal,
        }
    );

    const data = await response.json();

    if (!response.ok || typeof data.feedback !== 'string') {
        throw new Error(
            data.message ?? 'Unable to generate resume feedback.'
        );
    }

    return data;
}

/**
 *  takes the jobid and resume id 
 * @param {*} jobId 
 * @param {*} resumeId 
 * @param {*} token 
 * @returns the application for the job
 */
export async function ApplyForJob(jobId, resumeId, token) {
    try {
        const response = await fetch(getApiUrl("/api/applications/"), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                jobId: Number(jobId),
                resumeId: Number(resumeId)
            }),
        });
        const data = await response.json();

        if (!response.ok) {
            return null;
        }

        return data.application;
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * calles the server to get a specific job aplication history 
 * @param {*} jobId 
 * @param {*} token 
 * @returns  the application for the job
 */
export async function GetSpecificJobHistory(jobId, token) {
    try {

        const response = await fetch(
            getApiUrl(`/api/applications/history?jobId=${jobId}`),
            {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            }
        );

        if (!response.ok) {
            return null;
        }
        const data = await response.json();
        return data.application;
    } catch (error) {
        console.error("Error filtering jobs:", error);
        return null;
    }
}

export async function GetJobHistory(token) {
    try {
        const response = await fetch(getApiUrl(`/api/applications/history`), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data.applications;
    } catch (error) {
        console.error(error);
        return null;
    }
}

export async function RegisterPushInstallationApi(token, installationId) {
    const response = await fetch(getApiUrl("/api/notifications/push"), {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ installationId }),
    });
    if (!response.ok) {
        let message = `Push registration failed (${response.status}).`;
        try {
            const data = await response.json();
            if (typeof data.message === "string") message = data.message;
        } catch {
            // Keep the status-based message when the server does not return JSON.
        }
        throw new Error(message);
    }

    return true;
}

export async function UnregisterPushInstallationApi(token, installationId, options = {}) {
    const response = await fetch(
        getApiUrl(`/api/notifications/push/${encodeURIComponent(installationId)}`),
        {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
            ...options,
        },
    );
    return response.ok || response.status === 404;
}

export async function GetNotificationsApi(token) {
    const response = await fetch(getApiUrl("/api/notifications"), {
        headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) return [];

    const data = await response.json();
    return Array.isArray(data.notifications) ? data.notifications : [];
}

export async function CreateNotificationStreamTicketApi(token) {
    const response = await fetch(getApiUrl("/api/notifications/stream-ticket"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`Could not open notification stream (${response.status}).`);
    return response.json();
}

export function GetNotificationStreamUrl(ticket) {
    const streamUrl = new URL(getApiUrl("/api/notifications/stream"));
    streamUrl.searchParams.set("ticket", ticket);
    return streamUrl.toString();
}

export async function MarkNotificationReadApi(token, notificationId) {
    const response = await fetch(
        getApiUrl(`/api/notifications/${encodeURIComponent(notificationId)}`),
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ read: true }),
        },
    );
    return response.ok;
}

export async function GetUserPreferenceApi(token, key) {
    const response = await fetch(
        getApiUrl(`/api/preferences/${encodeURIComponent(key)}`),
        { headers: { Authorization: `Bearer ${token}` } },
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Could not load preference (${response.status}).`);

    const data = await response.json();
    return data.preference?.value ?? null;
}

export async function SetUserPreferenceApi(token, key, value) {
    const response = await fetch(
        getApiUrl(`/api/preferences/${encodeURIComponent(key)}`),
        {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ value }),
        },
    );
    if (!response.ok) {
        let message = `Could not update preference (${response.status}).`;
        try {
            const data = await response.json();
            if (typeof data.message === "string") message = data.message;
        } catch {
            // Keep the status-based message when the server does not return JSON.
        }
        throw new Error(message);
    }

    const data = await response.json();
    return data.preference?.value ?? null;
}

export async function SendTestNotificationApi(token) {
    const response = await fetch(getApiUrl("/api/notifications"), {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            type: "test",
            title: "Test notification",
            body: "Your notifications are working.",
        }),
    });

    if (!response.ok) {
        let message = `Test notification failed (${response.status}).`;
        try {
            const data = await response.json();
            if (typeof data.message === "string") message = data.message;
        } catch {
            // Keep the status-based message when the server does not return JSON.
        }
        throw new Error(message);
    }
    return true;
}

export async function RequestPasswordResetApi(email) {
    const response = await fetch(getApiUrl("/api/auth/forgot-password"), {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || "Password reset email could not be sent.");
    }
    return data.message;
}

export async function SendTestEmailApi(token) {
    const response = await fetch(getApiUrl("/api/auth/test-email"), {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || "Test email could not be sent.");
    }
    return data.message;
}

export async function ResetPasswordApi(token, password) {
    const response = await fetch(getApiUrl("/api/auth/reset-password"), {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, password }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.message || "Password could not be reset.");
    }
    return data.message;
}

/**
 * gets all the job postings of the logged in recruiter
 * @param {*} token
 * @returns a list of jobs 
 */
export async function GetMyJobsApi(token) {
    try {
        const response = await fetch(getApiUrl("/api/jobs/mine"), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
        const data = await response.json();

        if (!response.ok) {
            return [];
        }

        return data.jobs;
    } catch (error) {
        console.error(error);
        return [];
    }
}

/**
 * creates a job posting
 * @param {*} job object with the job fields  
 * (title, category, salary, employmentType, deadline, location, description, companyId)
 * @param {*} token
 * @returns the created job, or null if it failed
 */
export async function CreateJobApi(job, token) {
    try {
        const response = await fetch(getApiUrl("/api/jobs"), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                companyId: Number(job.companyId),
                title: job.title,
                category: job.category,
                location: job.location,
                description: job.description,
                salary: Number(job.salary),
                employmentType: job.employmentType,
                deadline: job.deadline,
            }),
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data.job;
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * edits a job posting
 * @param {*} jobId
 * @param {*} job object with all fields 
 * @param {*} token
 * @returns the updated job
 */
export async function UpdateJobApi(jobId, job, token) {
    try {
        const response = await fetch(getApiUrl(`/api/jobs/${jobId}`), {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                companyId: Number(job.companyId),
                title: job.title,
                category: job.category,
                location: job.location,
                description: job.description,
                salary: Number(job.salary),
                employmentType: job.employmentType,
                deadline: job.deadline,
            }),
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data.job;
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * deletes a job posting
 * @param {*} jobId
 * @param {*} token
 * @returns true if the job was deleted
 */
export async function DeleteJobApi(jobId, token) {
    try {
        const response = await fetch(getApiUrl(`/api/jobs/${jobId}`), {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        return response.ok;
    } catch (error) {
        console.error(error);
        return false;
    }
}

/**
 * gets all the applications submitted to a job for recruiter
 * @param {*} jobId
 * @param {*} token
 * @returns a list of applications
 */
export async function GetJobApplicationsApi(jobId, token) {
    try {
        const response = await fetch(getApiUrl(`/api/applications/jobs/${jobId}`), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        return data.applications;
    } catch (error) {
        console.error(error);
        return [];
    }
}

/**
 * gets one application with its status history jobseeker or recruiter
 * @param {*} applicationId
 * @param {*} token
 * @returns the application, or null if it failed
 */
export async function GetApplicationApi(applicationId, token) {
    try {
        const response = await fetch(getApiUrl(`/api/applications/${applicationId}`), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data.application;
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * changes the status of an application recruiter
 * @param {*} applicationId
 * @param {*} status the new status
 * @param {*} token
 * @returns the updated application
 */
export async function UpdateApplicationStatusApi(applicationId, status, token) {
    try {
        const response = await fetch(getApiUrl(`/api/applications/${applicationId}/status`), {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ status }),
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data.application;
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * gets all the companies 
 * @returns a list of companies
 */
export async function GetCompaniesApi() {
    try {
        const response = await fetch(getApiUrl("/api/companies"), {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
        });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        return data.companies;
    } catch (error) {
        console.error(error);
        return [];
    }
}

/**
 * gets array of all jobs that been archived
 * @returns all ArchivedJobs
 */
export async function GetArchivedJobsApi(token) {
    try {
        const response = await fetch(getApiUrl("/api/jobs/archived"), {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        return data.jobs;
    } catch (error) {
        console.error(error);
        return [];
    }
}

export async function GetSavedJobsApi(token) {
    try {
        const response = await fetch(getApiUrl("/api/saved-jobs"), {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        return data.jobs;
    } catch (error) {
        console.error(error);
        return [];
    }
}

/**
 * toggels a job from archived to not archived and vice verse
 * @param {*} jobId 
 * @returns the updated job 
 */
export async function ArchivedJobsApi(jobId, token, archive) {
    try {
        const response = await fetch(getApiUrl(`/api/jobs/${jobId}/archive`), {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ archive }),
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return data.job;
    } catch (error) {
        console.error(error);
        return null;
    }
}

/** 
 * 
 * @param {*} jobId 
 * @param {*} token 
 * @returns 
 */
export async function SaveJobApi(jobId, token) {
    try {
        const response = await fetch(
            getApiUrl(`/api/saved-jobs/${encodeURIComponent(jobId)}`),
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },

            }
        );

        if (!response.ok) {
            return { success: false, status: response.status };
        }

        const data = await response.json();
        return { success: true, status: response.status, data };
    } catch (error) {
        console.error(error);
        return { success: false, status: 0 };
    }
}

/**
 * 
 * @param {*} jobId 
 * @param {*} token 
 * @returns 
 */
export async function RemoveSavedJobApi(jobId, token) {
    try {
        const response = await fetch(
            getApiUrl(`/api/saved-jobs/${encodeURIComponent(jobId)}`),
            {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },

            }
        );

        if (!response.ok) {
            return { success: false, status: response.status };
        }

        return { success: true, status: response.status };
    } catch (error) {
        console.error(error);
        return { success: false, status: 0 };
    }
}

/**
 * gets all analytics for user
 * @returns a list of analytics
 */
export async function GetAnalyticsApi(token) {
    try {
        const response = await fetch(getApiUrl("/api/applications/analytics"), {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        return data.analytics;
    } catch (error) {
        console.error(error);
        return [];
    }
}

/**
 * asks the server to compare a PDF resume with the open jobs and apply to the best matches with AI
 * @param {*} resumeId - id of one of the user's PDF resumes
 * @param {*} token
 * @returns { result, error } where result has reviewedJobCount, appliedCount and the applied jobs
 */
export async function AutoApplyApi(resumeId, token) {
    try {
        const response = await fetch(getApiUrl("/api/applications/auto-apply"), {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ resumeId: Number(resumeId) }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            return { result: null, error: data.message ?? "Auto apply failed. Please try again." };
        }

        return { result: data, error: null };
    } catch (error) {
        console.error(error);
        return { result: null, error: "Auto apply failed. Make sure the server is running." };
    }
}

/**
 * Returns the resume of the application
 * /api/applications/:id/resume id of the application
 * @returns a resume
 */
export async function GetResumeAsRecruiterApi(token, id) {
    try {
        const response = await fetch(getApiUrl(`/api/applications/${encodeURIComponent(id)}/resume`), {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            return null;
        }

        const blob = await response.blob();
        return { url: URL.createObjectURL(blob), type: blob.type };
    } catch (error) {
        console.error(error);
        return null;
    }
}
