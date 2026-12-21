# NPCinator development workflow

These instructions apply to the `rolandneilands/NPCinator` fork.
Start from its current `main` and the [product roadmap](docs/product/roadmap.md).

## One story at a time

- Agree on the intended behaviour and acceptance criteria before making substantial changes.
- For an agreed implementation task, carry the story through implementation, verification
  and a draft pull request targeting this fork's `main`. Use a short-lived branch.
- Keep changes scoped to the story and reuse the existing build and test commands.
  For advice or review requests, report the findings in chat.
- Treat the original repository, `Wraith908/personal-website`, as the shared portfolio
  reference. Target development pull requests at `rolandneilands/NPCinator`.

## Verification and review

- Run the checks relevant to the change and verify the required **Build and Chromium**
  check on the draft PR. For service-worker, offline or collection-recovery changes,
  also run the PWA lifecycle suite with `npm run test:pwa:build`.
- Use GitHub Actions and Netlify Deploy Previews for routine checks and iPad review.
  Use Codespaces when an interactive terminal or local dev server is needed.
- In the draft PR, summarise the change, give evidence of checks run, link the Netlify
  preview when available, and flag any verification still owed.
- Leave the PR in draft for the maintainer to review and merge. Merging to `main`
  triggers the production Netlify deployment.
- When asked to check a commit or a merge, inspect the actual GitHub diff and checks.
  Verify the live build separately when deployment is part of the story.

For manual edits, give the file path, line numbers for the reviewed commit, and exact
Find, Replace or Insert anchors with paste-ready text. When handing off, record the
verified branch and commit, the last accepted story, the next story and any pending checks.
