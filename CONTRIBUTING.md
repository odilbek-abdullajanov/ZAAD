# Contributing to ZAAD

[Local setup](README.en.md) · [O‘zbekcha](README.md)

Before starting a feature, discuss the proposed change with the maintainer. Identify the affected interface and describe what the restaurant staff or guest should be able to do. The project retains its existing proprietary terms.

## Reproduce the problem

Use a local database and fictional restaurants. Record the steps, expected result and observed result. For a QR menu issue, include the browser and screen size. For an order issue, identify the order state before and after the action.

Keep customer details, bot tokens, passwords and production logs out of issues and commits. Report suspected security problems privately to the maintainer.

## Prepare a change

1. Create a branch from current main with `git switch -c fix/menu-layout`, substituting a descriptive branch name.
2. Keep the change focused. If an API response changes, check the dashboard, guest app and bot code that read it.
3. Run the checks below that apply to your change. Describe any checks you could not run.
4. Review `git diff --cached` before committing. Open a pull request against main with reproduction steps and test results.

## Check the affected workflow

| Change | What to verify |
| --- | --- |
| Frontend | Run `npm run build` in the affected app. Check both mobile and desktop layouts. |
| Orders | Create a test order and verify that its status agrees across the guest view and kitchen display. |
| Restaurant permissions | Use two fictional restaurants. Check that staff from one cannot view or edit the other’s records. See [data isolation tests](tests/test_data_isolation.py). |
| Database schema | Apply the migration to a disposable local database and document how to roll it back. |
| Documentation | Follow the changed steps and verify every relative link. |
