# Project workflow

Repository: `https://github.com/ChadALowe/thatsmybike.git`
Tracking branch: `main` on `origin`.

The user requests that completed changes to this game be saved to their GitHub repository after every update.

- After each completed user-requested update, run `npm run check` and any browser checks needed for the behavior changed.
- Review the diff and commit the project's changes with a clear message, then push the current tracking branch to the verified GitHub remote.
- Use the repository's default branch for the initial upload unless the user specifies a branch. Preserve any existing remote files and history.
- Never force-push or overwrite remote history to make a push succeed.
- If authentication, repository identification, branch protection, or permissions block a push, preserve the local work and clearly report that the push did not complete. Do not claim that changes are backed up remotely without verifying the push.
- Keep the game canvas-only. Do not reintroduce a surrounding website, sidebar, header, or promotional panels.
- The vehicle being stolen is a motorbike with a wheel lock, not a pedal bicycle.
- Keep the player visible throughout controllable gameplay and retain usable on-screen mobile controls with multi-touch support in portrait and landscape.
