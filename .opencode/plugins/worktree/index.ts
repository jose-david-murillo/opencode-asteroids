import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { Plugin } from "@opencode/plugin"

const run = promisify(execFile)

const MAX_NAME_LENGTH = 40
const MAX_WORDS = 4
const STOP_WORDS = new Set([
  "a", "al", "and", "at", "be", "by", "como", "con", "cuando", "de", "del",
  "el", "en", "es", "esta", "este", "estos", "estas", "for", "from", "in",
  "is", "la", "las", "le", "les", "lo", "los", "mas", "me", "mi", "muy",
  "ni", "no", "nos", "o", "of", "on", "para", "por", "que", "se", "ser",
  "si", "son", "su", "sus", "te", "that", "the", "this", "to", "tu", "tus",
  "u", "un", "una", "with", "y", "ya",
])

const toKebabCase = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

const fitLength = (name: string) => {
  if (name.length <= MAX_NAME_LENGTH) return name
  const cut = name.slice(0, MAX_NAME_LENGTH)
  const boundary = cut.lastIndexOf("-")
  return boundary > 0 ? cut.slice(0, boundary) : cut
}

const buildName = (text: string) => {
  const normalized = toKebabCase(text)
  if (normalized.length <= MAX_NAME_LENGTH) return normalized

  // Si es largo, descarta conectores y limita a las primeras palabras significativas
  const meaningful = normalized
    .split("-")
    .filter((word) => !STOP_WORDS.has(word))
    .slice(0, MAX_WORDS)
    .join("-")

  return fitLength(meaningful || normalized)
}

export default Plugin.define({
  id: "local.worktree",
  async setup(ctx) {
    await ctx.command.transform((editor) => {
      editor.add({
        name: "worktree",
        description: "Crea un git worktree en .worktrees/<nombre>",
        execute: async ({ prompt }) => {
          const name = buildName(prompt.text ?? "")
          if (!name) throw new Error("Uso: /worktree <nombre-del-worktree>")

          await run("git", ["worktree", "add", `.worktrees/${name}`], {
            cwd: ctx.location.directory,
          })
        },
      })
    })
  },
})
