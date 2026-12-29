# Deploys

What a deploy that touches a production database or a running server has to
prove. `codeality ship` covers the push and the wait; this covers the two ends.

## Dump the database before a migration

A migration that goes wrong is undone from a copy taken just before it, not from
last night's backup.

- **When:** in the deploy itself, after it finds a pending migration and before
  it runs the first one. A deploy with no migration takes no dump.
- **If the dump fails, no migration runs** and the deploy stops.
- **Complete or absent:** write to `<name>.partial` and rename it when the dump
  tool has exited with 0 and the file is closed. A cut-off dump must never have
  the final name.
- **Whole:** one consistent snapshot, with triggers, routines and events.
  `mariadb-dump` needs `--single-transaction --triggers --routines --events`;
  `pg_dump` includes them.
- **Private:** directory `0700`, file `0600`, on the database host or another
  one with the same protection. Pass the password in the environment or an
  option file, never as an argument: other users can read arguments.
- **Retention:** keep the newest five, and delete older ones only after the new
  one is complete. These are for undoing a deploy. They do not replace the
  regular backup, which lives on another machine.

## Rehearse the restore

A dump nobody has restored is not known to work. Rehearse it once per project,
and again when the dump command, the database version or the triggers change.

1. Check the file: `gzip -t`, and the closing line of the dump (`Dump completed`
   for MariaDB and MySQL, `PostgreSQL database dump complete` for PostgreSQL).
2. Start a separate instance with its own data directory and socket, no network
   listener, and the same version, SQL mode and collation as production. Never
   load a dump into production to test it: it discards everything written since.
3. Before the first load, prove that the client is on the copy, for example by
   printing its data directory.
4. Create the users that own triggers, views and routines. Without them the load
   can stop halfway, or the triggers fail later, when they first fire.
5. Load it, and time it. That time is how long a real restore takes.
6. Compare the copy with the source, with the list below.
7. Stop the instance and delete it and any dump made for the rehearsal. It holds
   real personal data.
8. Write the commands that worked, the time and the date in the project's deploy
   document.

Compare, for a dump taken while nothing was being written or with the later rows
left out:

| What                             | How                                                                       |
| -------------------------------- | ------------------------------------------------------------------------- |
| Tables                           | count in `information_schema.tables`                                      |
| Rows                             | `COUNT(*)` of each table, not the estimate in `information_schema`        |
| Contents                         | `CHECKSUM TABLE`, or an ordered hash of each table                        |
| Foreign keys and checks          | count in `information_schema`                                             |
| Triggers, routines, views        | count, and the definer of each exists                                     |
| Rules the database itself forces | try the forbidden `UPDATE` and `DELETE` on the copy: each one has to fail |

The last row matters most for records that must not change, such as issued
invoices. A trigger can be present and not fire.

`doctor` does not check for the dump. The migration of a production database
runs from a hosting panel, a remote script or the application at startup, often
outside the repository, and a `migrate` command in a workflow usually belongs to
a test database. A check would report those and miss the real ones.

## Prove which commit runs

`ship --live <command>` waits until the command prints the pushed commit. Ask
the processes, not the files: after a failed restart, `current` points at the
new release and the old process still serves.

### Processes on a Linux host

Each release has its own directory and a `REVISION` file with its commit,
written when the release is built and never changed. Copy
[`running-commit.sh`](../../packages/codeality/src/ship/running-commit.sh) into
the project:

```json
"ship": "pnpm dlx \"@syntopica/codeality@>=0.4.0\" ship --live \"ssh host 'sh -s -- /srv/shop server.js' < scripts/running-commit.sh\""
```

It reads `/proc/<pid>/cwd` of every process of the application, and prints a
commit only when all of them started in a release with that commit. It fails
when an old process is still alive, when a release was removed below a running
process, and when no process runs. It relies on the process keeping the
directory it started in: an application that calls `chdir` needs the endpoint.

### An endpoint

Where there is no access to the host, let the application answer:

```bash
curl -fsS https://shop.example/health | jq -r .commit
```

- The value is built in, or read **once when the process starts**. Read on each
  request through `current`, it repeats what the link says.
- Send `Cache-Control: no-store`.
- Behind a load balancer one request reaches one instance. Ask each instance, or
  let the platform report the rollout.
- A commit of a private repository tells a visitor little, but ask for a token
  if the endpoint returns anything else.
