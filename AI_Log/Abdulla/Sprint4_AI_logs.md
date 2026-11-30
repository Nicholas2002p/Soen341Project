## Sprint 4 – AI Usage Log

## Entry 1: Implementation Guidance for Navbar Profile Display

**Task ID/Title:** Navbar Profile Display

**Purpose of AI Use:** Plan how to display the signed-in user’s name and profile picture in the navbar.

**AI Tool Used:** AI assistant.

**Chat Link or Prompt/Response:** See Prompt 2 in Appendix C.

**AI-Suggested Content:**

- Reuse the existing profile endpoint and handle the default picture.
- Link the name and picture to the profile page and update the navbar picture immediately after an upload.
- Follow the team’s shared styling conventions.

**Validation:** Reviewed the suggested steps for signed-in, signed-out, and profile picture upload scenarios.

**Decision:** Used as implementation guidance.

**Reflection:** AI helped me plan how to keep the navbar picture in sync with the profile page.

**Responsible Person:** Abdulla

## Appendix C – Sprint 3 Prompt and Response

### Prompt 1 – Navbar Profile Display Implementation Structure

**Prompt (reconstructed):**

Help me show the signed-in user’s name and profile picture in the navbar, link them to the profile page, and update the picture right after an upload.

**AI Response:**

**Structure guide: how the navbar profile display works**

1. **Find where it belongs.** The navbar's right side is the account section. It shows Sign in when logged out, and the notifications and Logout when logged in. The new part goes in the logged-in view.
2. **Get the data.** When the user is logged in, ask the backend for their profile, which already has their first and last name and picture URL. No backend changes were needed.
3. **Handle the picture URL.**
   - Users with no upload get a default picture, which comes back as a path on the server, so put the server address in front.
   - If the profile page just uploaded a new picture, show that one right away instead of the saved one.
4. **Display it.** Show a small round picture with the name next to it, both wrapped in a link to the profile page. Show nothing until the profile loads, so there's no flicker or empty spot.
5. **Style it.**
   - Use the team's shared style helpers for the flex layout and the size.
   - Use a paragraph for the name (spans are reserved for error messages).
   - Add a divider line before Logout and equal padding on both sides of the navbar.
6. **Keep it in sync with the team.** Pull the latest shared branch before review, resolve conflicts by keeping both sides' changes, and re-request review after each round of fixes.
7. **Test it.** Check it signed in, signed out, and on the profile page. Take screenshots for the reviewer when they can't easily run it themselves.
