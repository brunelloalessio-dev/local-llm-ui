/**
 * The dot before the state of the model: red without a server, green when the model is ready, amber
 * when it still has to be loaded.
 *
 * @param props.online - the server answers
 * @param props.loaded - the model is in memory, or needs none here
 * @returns the dot
 */
export function ModelDot({ online, loaded }: { online: boolean; loaded: boolean }) {
  const colour = !online ? 'bg-red-400' : loaded ? 'bg-emerald-400' : 'bg-amber-300'
  return <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${colour}`} />
}
