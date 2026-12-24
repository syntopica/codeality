import { spawn } from 'node:child_process'

/** Run a command to its end and return its exit status with everything it printed. */
export function runCapturedCommand(command, commandArguments, directory) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArguments, {
      cwd: directory,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const output = { stdout: '', stderr: '' }
    for (const stream of ['stdout', 'stderr']) {
      child[stream].setEncoding('utf8')
      child[stream].on('data', (chunk) => {
        output[stream] += chunk
      })
    }
    child.on('error', reject)
    child.on('close', (status) => {
      resolve({ status, output: `${output.stdout}${output.stderr}`.trim() })
    })
  })
}
