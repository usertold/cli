# UserTold CLI

Record interviews on your website with participant consent. Download the original screen recording, audio and transcript for yourself or your agent.

## Install

Use Node.js 20 or newer.

```bash
npm install --global usertold
usertold auth login
usertold project list
usertold project use acme/lessons
```

## Place an invitation on a lesson page

Install the snippet once, then check the page.

```bash
usertold project snippet
usertold project verify-widget-installation --url https://example.com/lesson
usertold interview create --website https://example.com/lesson --task "Finish the daily lesson"
```

The draft stays off until you start it. Use the handle returned by create.

```bash
usertold interview invitations
usertold interview start daily-lesson
usertold interview pause daily-lesson
```

**Observation** shows the task and lets the visitor work independently. Add `--read-aloud` to speak the task once. **Voice** adds a brief introduction and a conversation after the task.

```bash
usertold interview create --website https://example.com/lesson --task "Finish the daily lesson" --mode voice
```

## Send a Chrome link instead

For one participant, create a private observation link and share the returned URL directly. No widget is needed.

```bash
usertold interview link --website https://example.com/lesson --task "Finish the daily lesson"
```

## Get the recording

```bash
usertold interview list
usertold interview artifacts int_123 --json
usertold interview screen int_123
usertold interview audio int_123
usertold interview transcript int_123
```

Each interview can have different files, depending on consent, device and recording format. Check availability before downloading. Signed URLs expire and grant access to anyone holding them. Keep them private.

See the [command guide](docs/COMMAND_SURFACE.md) or run `usertold --help --json`.

## License

[Apache-2.0](LICENSE). See [trademarks](TRADEMARKS.md), [security](SECURITY.md) and [contributing](CONTRIBUTING.md).
