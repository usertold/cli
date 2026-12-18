export type RegistryOperation = 'read' | 'write' | 'delete';
export type RegistryAuth = 'required' | 'optional' | 'none';

export type RegistryPositional = { name: string; required: boolean; description: string };
export type RegistryOptionRef = string | {
  name: string;
  type?: 'boolean' | 'string' | 'integer' | 'number' | 'enum' | 'json';
  values?: string[];
  description?: string;
  aliases?: string[];
};
export type RegistryLeaf = {
  summary: string;
  usage?: string;
  positionals: RegistryPositional[];
  options: RegistryOptionRef[];
  requiredOptions: string[];
  examples: string[];
  operation: RegistryOperation;
  auth: RegistryAuth;
  pagination?: { style: 'limit_offset'; parameters: ['limit', 'offset'] };
  destructive?: boolean;
};
export type RegistryCommand =
  | ({ kind: 'command' } & RegistryLeaf)
  | { kind: 'group'; summary: string; subcommands: Record<string, RegistryLeaf> };

export const COMMAND_REGISTRY: Record<string, RegistryCommand> =
{
  "auth": {
    "kind": "group",
    "summary": "Authenticate and inspect the current CLI session.",
    "subcommands": {
      "login": {
        "summary": "Sign in using OAuth or a provided token.",
        "positionals": [],
        "options": [
          "token",
          "no-browser",
          "port"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold auth login --help"
        ],
        "operation": "write",
        "auth": "none"
      },
      "logout": {
        "summary": "Remove stored CLI credentials.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold auth logout --help"
        ],
        "operation": "write",
        "auth": "none"
      },
      "whoami": {
        "summary": "Show the authenticated profile and organization handles.",
        "positionals": [],
        "options": [
          "no-verify"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold auth whoami --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "token": {
        "summary": "Print the active access token metadata.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold auth token --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "terms": {
        "summary": "Review Terms of Service acceptance status, or accept the latest Terms.",
        "positionals": [
          {
            "name": "action",
            "required": false,
            "description": "Optional action: accept, review, or status."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold auth terms",
          "usertold auth terms accept"
        ],
        "operation": "write",
        "auth": "required"
      },
      "browser-session": {
        "summary": "Mint short-lived browser credentials for Playwright or shell automation.",
        "positionals": [],
        "options": [
          {
            "name": "format",
            "type": "enum",
            "values": [
              "storage",
              "env",
              "cookie",
              "jwt"
            ],
            "description": "Credential format: Playwright storage state, environment assignment, cookie, or raw JWT."
          },
          "token",
          {
            "name": "base-url",
            "description": "Override the UserTold app origin."
          },
          "output"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold auth browser-session --output storage-state.json",
          "usertold auth browser-session --format env"
        ],
        "operation": "write",
        "auth": "required"
      }
    }
  },
  "project": {
    "kind": "group",
    "summary": "Create, inspect, configure, select, and embed UserTold projects.",
    "subcommands": {
      "list": {
        "summary": "List projects in an organization.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": false,
            "description": "Organization handle. Falls back to your personal org when omitted."
          }
        ],
        "options": [
          "org"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold project list --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "use": {
        "summary": "Select the current project for subsequent commands.",
        "positionals": [
          {
            "name": "projectRef",
            "required": true,
            "description": "Canonical org/project ref, for example acme/checkout."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold project use --help"
        ],
        "operation": "write",
        "auth": "required"
      },
      "current": {
        "summary": "Show the currently selected project.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold project current --help"
        ],
        "operation": "read",
        "auth": "none"
      },
      "create": {
        "summary": "Create a project.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": false,
            "description": "Organization handle. Falls back to your personal org when omitted."
          }
        ],
        "options": [
          "name",
          "handle",
          "description",
          "org"
        ],
        "requiredOptions": [
          "name"
        ],
        "examples": [
          "usertold project create --help"
        ],
        "operation": "write",
        "auth": "required"
      },
      "get": {
        "summary": "Get project details.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold project get --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "update": {
        "summary": "Update project metadata.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [
          "name",
          "handle",
          "description"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold project update --help"
        ],
        "operation": "write",
        "auth": "required"
      },
      "delete": {
        "summary": "Delete a project.",
        "positionals": [
          {
            "name": "projectRef",
            "required": true,
            "description": "Canonical org/project ref, for example acme/checkout."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold project delete --help"
        ],
        "operation": "delete",
        "auth": "required",
        "destructive": true
      },
      "snippet": {
        "summary": "Print the Project-owned install-once widget snippet.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold project snippet acme/checkout"
        ],
        "operation": "read",
        "auth": "required"
      },
      "verify-widget-installation": {
        "summary": "Check an exact public page for the widget loader, Project key, CSP, and Permissions-Policy.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [
          "url"
        ],
        "requiredOptions": [
          "url"
        ],
        "examples": [
          "usertold project verify-widget-installation acme/checkout --url https://example.com --json"
        ],
        "operation": "read",
        "auth": "required"
      },
      "status": {
        "summary": "Check the project name and widget key availability.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold project status --help"
        ],
        "operation": "read",
        "auth": "required"
      }
    }
  },
  "interview": {
    "kind": "group",
    "summary": "Invite participants and retrieve their recordings, audio and transcripts.",
    "subcommands": {
      "create": {
        "summary": "Save a widget invitation for one page. It stays off until you start it.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [
          "website",
          "task",
          "mode",
          "read-aloud"
        ],
        "requiredOptions": [
          "website",
          "task"
        ],
        "examples": [
          "usertold interview create --website https://example.com/lesson --task \"Finish the daily lesson\"",
          "usertold interview create --website https://example.com/lesson --task \"Finish the daily lesson\" --mode voice"
        ],
        "operation": "write",
        "auth": "required"
      },
      "invitations": {
        "summary": "List widget invitations and their handles.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold interview invitations"
        ],
        "operation": "read",
        "auth": "required"
      },
      "start": {
        "summary": "Show an invitation on the website. Recording requires participant consent.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "handle",
            "required": true,
            "description": "Widget invitation handle from interview create or interview invitations."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold interview start daily-lesson"
        ],
        "operation": "write",
        "auth": "required"
      },
      "pause": {
        "summary": "Stop inviting visitors while existing interviews finish.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "handle",
            "required": true,
            "description": "Widget invitation handle from interview create or interview invitations."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold interview pause daily-lesson"
        ],
        "operation": "write",
        "auth": "required"
      },
      "link": {
        "summary": "Create a private Chrome recording link for one participant to try a task.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [
          "website",
          "task",
          "external-ref"
        ],
        "requiredOptions": [
          "website",
          "task"
        ],
        "examples": [
          "usertold interview link --website https://example.com/lesson --task \"Finish the daily lesson\""
        ],
        "operation": "write",
        "auth": "required"
      },
      "revoke": {
        "summary": "Revoke a Chrome recording invitation.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "invitationId",
            "required": true,
            "description": "Invitation ID from interview link."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold interview revoke invite_123"
        ],
        "operation": "delete",
        "auth": "required",
        "destructive": true
      },
      "list": {
        "summary": "List recorded interviews in this project.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          }
        ],
        "options": [
          "limit",
          "offset"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold interview list --help"
        ],
        "operation": "read",
        "auth": "required",
        "pagination": {
          "style": "limit_offset",
          "parameters": [
            "limit",
            "offset"
          ]
        }
      },
      "transcript": {
        "summary": "Print the interview transcript.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "interviewId",
            "required": true,
            "description": "Interview ID."
          }
        ],
        "options": [
          {
            "name": "raw",
            "description": "Print the original stored transcript without rebuilding it from messages."
          }
        ],
        "requiredOptions": [],
        "examples": [
          "usertold interview transcript --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "artifacts": {
        "summary": "Show which interview files are ready and their temporary download links.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "interviewId",
            "required": true,
            "description": "Interview ID."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold interview artifacts acme/checkout int_123",
          "usertold interview artifacts acme/checkout int_123 --json"
        ],
        "operation": "read",
        "auth": "required"
      },
      "artifact": {
        "summary": "Print a temporary download URL or save one interview file.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "interviewId",
            "required": true,
            "description": "Interview ID."
          },
          {
            "name": "artifactKind",
            "required": true,
            "description": "File kind: screen, audio, assistant_audio, transcript_text, transcript_vtt or events."
          }
        ],
        "options": [
          "download",
          "output"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold interview artifact int_123 screen",
          "usertold interview artifact int_123 assistant_audio --download"
        ],
        "operation": "read",
        "auth": "required"
      },
      "screen": {
        "summary": "Download screen recording media.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "interviewId",
            "required": true,
            "description": "Interview ID."
          }
        ],
        "options": [
          "output"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold interview screen --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "audio": {
        "summary": "Download the participant audio track.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref, for example acme/checkout. Falls back to the current project set via `usertold project use`."
          },
          {
            "name": "interviewId",
            "required": true,
            "description": "Interview ID."
          }
        ],
        "options": [
          "output"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold interview audio --help"
        ],
        "operation": "read",
        "auth": "required"
      }
    }
  },
  "billing": {
    "kind": "group",
    "summary": "Inspect prepaid balance and interview billing.",
    "subcommands": {
      "status": {
        "summary": "Show prepaid balance and current rates.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold billing status --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "history": {
        "summary": "List recent billing events.",
        "positionals": [],
        "options": [
          "limit",
          "offset"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold billing history --help"
        ],
        "operation": "read",
        "auth": "required",
        "pagination": {
          "style": "limit_offset",
          "parameters": [
            "limit",
            "offset"
          ]
        }
      },
      "interviews": {
        "summary": "List interview charges, exclusions, and refunds.",
        "positionals": [],
        "options": [
          "limit",
          "offset"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold billing interviews --limit 50 --json"
        ],
        "operation": "read",
        "auth": "required",
        "pagination": {
          "style": "limit_offset",
          "parameters": [
            "limit",
            "offset"
          ]
        }
      }
    }
  },
  "export": {
    "kind": "group",
    "summary": "Create and download self-service data export bundles.",
    "subcommands": {
      "start": {
        "summary": "Queue a self-service data export.",
        "positionals": [],
        "options": [
          "wait",
          "output"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold export start --help"
        ],
        "operation": "write",
        "auth": "required"
      },
      "list": {
        "summary": "List recent data export jobs.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold export list --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "status": {
        "summary": "Show data export job status.",
        "positionals": [
          {
            "name": "exportJobId",
            "required": true,
            "description": "Data export job ID."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold export status --help"
        ],
        "operation": "read",
        "auth": "required"
      },
      "download": {
        "summary": "Download a completed data export bundle.",
        "positionals": [
          {
            "name": "exportJobId",
            "required": true,
            "description": "Data export job ID."
          }
        ],
        "options": [
          "output"
        ],
        "requiredOptions": [],
        "examples": [
          "usertold export download --help"
        ],
        "operation": "read",
        "auth": "required"
      }
    }
  },
  "completions": {
    "kind": "group",
    "summary": "Generate shell completion scripts.",
    "subcommands": {
      "bash": {
        "summary": "bash completions.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold completions bash --help"
        ],
        "operation": "read",
        "auth": "none"
      },
      "zsh": {
        "summary": "zsh completions.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold completions zsh --help"
        ],
        "operation": "read",
        "auth": "none"
      },
      "fish": {
        "summary": "fish completions.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold completions fish --help"
        ],
        "operation": "read",
        "auth": "none"
      }
    }
  },
  "organization": {
    "kind": "group",
    "summary": "Create and fully manage UserTold organizations (workspaces).",
    "subcommands": {
      "list": {
        "summary": "List organizations available to the current user.",
        "positionals": [],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold organization list --json"
        ],
        "operation": "read",
        "auth": "required"
      },
      "create": {
        "summary": "Create an organization.",
        "positionals": [],
        "options": [
          "name",
          "handle"
        ],
        "requiredOptions": [
          "name",
          "handle"
        ],
        "examples": [
          "usertold organization create --name \"Acme\" --handle acme"
        ],
        "operation": "write",
        "auth": "required"
      },
      "participants": {
        "summary": "List organization participants and their project access.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold organization participants acme --json"
        ],
        "operation": "read",
        "auth": "required"
      },
      "update-participant": {
        "summary": "Update a participant role and project access.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle."
          },
          {
            "name": "userId",
            "required": true,
            "description": "Participant user ID."
          }
        ],
        "options": [
          "role",
          "access",
          "projects"
        ],
        "requiredOptions": [
          "role"
        ],
        "examples": [
          "usertold organization update-participant acme 42 --role member --access selected --projects prj_one,prj_two"
        ],
        "operation": "write",
        "auth": "required"
      },
      "remove-participant": {
        "summary": "Remove a participant from an organization.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle."
          },
          {
            "name": "userId",
            "required": true,
            "description": "Participant user ID."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold organization remove-participant acme 42"
        ],
        "operation": "delete",
        "auth": "required",
        "destructive": true
      },
      "invitations": {
        "summary": "List pending organization invitations.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold organization invitations acme --json"
        ],
        "operation": "read",
        "auth": "required"
      },
      "invite": {
        "summary": "Invite a person with a role and project access.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle."
          }
        ],
        "options": [
          "email",
          "role",
          "access",
          "projects"
        ],
        "requiredOptions": [
          "email",
          "role"
        ],
        "examples": [
          "usertold organization invite acme --email teammate@example.com --role member --access all"
        ],
        "operation": "write",
        "auth": "required"
      },
      "share-project": {
        "summary": "Invite a person to one project.",
        "positionals": [
          {
            "name": "projectRef",
            "required": true,
            "description": "Canonical org/project ref."
          }
        ],
        "options": [
          "email"
        ],
        "requiredOptions": [
          "email"
        ],
        "examples": [
          "usertold organization share-project acme/checkout --email teammate@example.com"
        ],
        "operation": "write",
        "auth": "required"
      },
      "resend-invitation": {
        "summary": "Resend an organization invitation.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle."
          },
          {
            "name": "invitationId",
            "required": true,
            "description": "Invitation ID."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold organization resend-invitation acme inv_123"
        ],
        "operation": "write",
        "auth": "required"
      },
      "revoke-invitation": {
        "summary": "Revoke an organization invitation.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle."
          },
          {
            "name": "invitationId",
            "required": true,
            "description": "Invitation ID."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold organization revoke-invitation acme inv_123"
        ],
        "operation": "delete",
        "auth": "required",
        "destructive": true
      },
      "inspect-invitation": {
        "summary": "Inspect an invitation token before signing in.",
        "positionals": [],
        "options": [
          "token"
        ],
        "requiredOptions": [
          "token"
        ],
        "examples": [
          "usertold organization inspect-invitation --token TOKEN --json"
        ],
        "operation": "read",
        "auth": "none"
      },
      "accept-invitation": {
        "summary": "Accept an invitation into an organization.",
        "positionals": [
          {
            "name": "orgHandle",
            "required": true,
            "description": "Organization handle from the invitation."
          }
        ],
        "options": [
          "token"
        ],
        "requiredOptions": [
          "token"
        ],
        "examples": [
          "usertold organization accept-invitation acme --token TOKEN"
        ],
        "operation": "write",
        "auth": "required"
      }
    }
  },
  "settings": {
    "kind": "group",
    "summary": "Manage documented project settings without exposing arbitrary configuration.",
    "subcommands": {
      "show": {
        "summary": "Show masked project settings.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref; defaults to the selected project."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold settings show acme/checkout --json"
        ],
        "operation": "read",
        "auth": "required"
      },
      "set": {
        "summary": "Set a documented project setting.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref; defaults to the selected project."
          }
        ],
        "options": [
          {
            "name": "key",
            "type": "enum",
            "values": [
              "openai_api_key",
              "retention_days"
            ],
            "description": "Documented project setting."
          },
          "value"
        ],
        "requiredOptions": [
          "key",
          "value"
        ],
        "examples": [
          "usertold settings set acme/checkout --key retention_days --value 90"
        ],
        "operation": "write",
        "auth": "required"
      },
      "delete": {
        "summary": "Remove a documented project setting.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref; defaults to the selected project."
          }
        ],
        "options": [
          {
            "name": "key",
            "type": "enum",
            "values": [
              "openai_api_key",
              "retention_days"
            ],
            "description": "Documented project setting."
          }
        ],
        "requiredOptions": [
          "key"
        ],
        "examples": [
          "usertold settings delete acme/checkout --key openai_api_key"
        ],
        "operation": "delete",
        "auth": "required",
        "destructive": true
      },
      "validate": {
        "summary": "Validate a setting value before saving it.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref; defaults to the selected project."
          }
        ],
        "options": [
          {
            "name": "key",
            "type": "enum",
            "values": [
              "openai_api_key",
              "retention_days"
            ],
            "description": "Documented project setting."
          },
          "value"
        ],
        "requiredOptions": [
          "key",
          "value"
        ],
        "examples": [
          "usertold settings validate acme/checkout --key retention_days --value 90"
        ],
        "operation": "write",
        "auth": "required"
      },
      "key-health": {
        "summary": "Check the configured OpenAI key health.",
        "positionals": [
          {
            "name": "projectRef",
            "required": false,
            "description": "Canonical org/project ref; defaults to the selected project."
          }
        ],
        "options": [],
        "requiredOptions": [],
        "examples": [
          "usertold settings key-health acme/checkout --json"
        ],
        "operation": "read",
        "auth": "required"
      }
    }
  }
};
