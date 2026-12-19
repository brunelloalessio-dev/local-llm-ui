/**
 * The models offered by «Download a model» in the model menu: a few good ones for Fioca, from the
 * smallest to the largest. Weights read from Ollama's registry on 15/12/2026.
 */
import { modelFit } from './modelSize'
import { isInstalled } from './recommendedModel'

/** What a model is good for, as the sheet says it in one line. */
export type ModelUse = 'small' | 'balanced' | 'daily' | 'best' | 'light' | 'code'

/**
 * One model of the list: its name in Ollama, its download weight in bytes and what it is for. `mlx` marks
 * the variant for Ollama's MLX engine, offered only on a Mac with Apple Silicon.
 */
export type CatalogModel = { name: string; bytes: number; use: ModelUse; mlx?: true }

/** A row of the catalog, with its MLX variant when Ollama has one worth offering. */
type CatalogEntry = Omit<CatalogModel, 'mlx'> & { mlxVariant?: { name: string; bytes: number } }

/**
 * The `-mlx` tags of Gemma 4 carry the multi-token prediction drafter (`draft.model.*` in the
 * registry manifest, checked on 17/12/2026): faster answers with the same text, on Ollama 0.31 or later.
 * The small e2b has none here: its MLX variant weighs 7.5 GB instead of 4.3, too much for the Macs it is for.
 */
const CATALOG: CatalogEntry[] = [
  { name: 'gemma4:e2b-it-qat', bytes: 4.3e9, use: 'small' },
  { name: 'qwen3.5:9b', bytes: 6.6e9, use: 'light', mlxVariant: { name: 'qwen3.5:9b-mlx', bytes: 8.9e9 } },
  { name: 'gemma4:12b-it-qat', bytes: 7.2e9, use: 'balanced', mlxVariant: { name: 'gemma4:12b-mlx', bytes: 7.7e9 } },
  { name: 'qwen2.5-coder:14b', bytes: 9.0e9, use: 'code' },
  {
    name: 'gemma4:26b-a4b-it-qat',
    bytes: 15.6e9,
    use: 'daily',
    mlxVariant: { name: 'gemma4:26b-mlx', bytes: 18e9 }
  },
  { name: 'gemma4:31b-it-qat', bytes: 18.9e9, use: 'best', mlxVariant: { name: 'gemma4:31b-mlx', bytes: 19e9 } }
]

/** Every model of the list, MLX variants included, so their weight is known wherever a name is looked up. */
export const MODEL_CATALOG: CatalogModel[] = CATALOG.flatMap(({ mlxVariant, ...model }) =>
  mlxVariant ? [model, { ...mlxVariant, use: model.use, mlx: true as const }] : [model]
)

/**
 * The list the sheet shows: the one suggested for this computer first, then the others by weight;
 * the ones already on the computer are left out. On a Mac with Apple Silicon a model with an MLX variant
 * is offered twice. The MLX one comes first only when it fits easily in the memory: measured on 17/12/2026
 * on an M5 with 24 GB, `gemma4:26b-mlx` (18 GB, «tight») wrote 27 tokens a second against 37 of the GGUF,
 * while a smaller one leaves room to MLX and its drafter.
 *
 * @param suggested - the name `recommendedModel` gives for this computer
 * @param installed - the models Ollama already has
 * @param appleSilicon - true on a Mac with an Apple processor
 * @param memory - the memory of the computer in bytes, or null when unknown (then MLX comes second)
 * @returns the models to offer
 * @example catalogFor('gemma4:12b-it-qat', ['gemma4:e2b-it-qat'])[0].name // 'gemma4:12b-it-qat'
 * @example catalogFor('gemma4:12b-it-qat', [], true, 24 * 1024 ** 3)[0].name // 'gemma4:12b-mlx'
 */
export function catalogFor(
  suggested: string,
  installed: string[],
  appleSilicon = false,
  memory: number | null = null
): CatalogModel[] {
  const ordered = [
    ...CATALOG.filter((model) => model.name === suggested),
    ...CATALOG.filter((model) => model.name !== suggested)
  ]
  return ordered
    .flatMap(({ mlxVariant, ...model }) => {
      if (!appleSilicon || !mlxVariant) return [model]
      const mlx = { ...mlxVariant, use: model.use, mlx: true as const }
      return modelFit(mlx.bytes, memory) === 'fits' ? [mlx, model] : [model, mlx]
    })
    .filter((model) => !isInstalled(installed, model.name))
}

/**
 * Whether a name typed by hand can be asked of Ollama: the same rule the computer checks.
 *
 * @param name - what was typed
 * @returns true for a name like `llama3.2:3b` or `user/model:tag`
 */
export const validModelName = (name: string): boolean => /^[\w.:/-]{1,120}$/.test(name)
