# UserTold recording commands

Start with `usertold auth login`. Select a project once or pass its reference to each command. Append `--dry-run` to preview a command without sending a request. Use `--json` for scripts.

## Website widget

```bash
usertold project create acme --name Lessons --handle lessons
usertold project use acme/lessons
usertold project snippet
usertold project verify-widget-installation --url https://example.com/lesson
usertold interview create --website https://example.com/lesson --task "Finish the daily lesson" --read-aloud
usertold interview invitations
usertold interview start daily-lesson
usertold interview pause daily-lesson
```

Use the exact HTTPS page without a query string or fragment. Install the snippet before starting a draft. Replace `daily-lesson` with the handle returned by `create`. Starting the invitation lets visitors choose whether to participate. Pausing stops new invitations while current participants finish.

Observation is the default. The task appears as text and can be read aloud once. For a voice introduction, independent work and a voice debrief, use `--mode voice` instead of `--read-aloud`.

## Chrome link

```bash
usertold interview link --website https://example.com/lesson --task "Try a daily lesson" --external-ref lesson-invite-1
usertold interview revoke invite_123
```

Send the private launch URL to one participant. Chrome links support observation with a written task. Reuse an external reference only when retrying the same invitation. Revoke a link using its invitation ID.

## Files for you or your agent

```bash
usertold interview list acme/lessons --limit 10 --json
usertold interview artifacts int_123 --json
usertold interview screen int_123
usertold interview audio int_123
usertold interview artifact int_123 assistant_audio --download
usertold interview artifact int_123 transcript_vtt --download --output lesson.vtt
usertold interview transcript int_123 --raw
```

The manifest lists `screen`, `audio`, `assistant_audio`, `transcript_text`, `transcript_vtt` and `events`. Unavailable tracks have no download URL. Audio may be embedded in the video. The transcript command can display messages when a text file is unavailable. Use `--raw` for the stored text.

A single `artifact` command prints a temporary signed URL unless you specify `--download`. Protect links and files as private participant data. Downloads stream to a temporary file and verify the expected size before creating the destination. Existing files are never overwritten.

## Account and project controls

Use `organization` to manage access, `settings` for retention and provider keys, `billing` for usage, `export` for account data, and `completions` for shell completion. Run `usertold --help` for the full list.
