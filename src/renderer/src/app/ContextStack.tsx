import type { Context, ReactNode } from 'react'

/** One context and the value it provides; build it with `bind` so the two types match. */
export type Binding = readonly [Context<never>, unknown]

/**
 * Pairs a context with its value.
 *
 * @param context - the context
 * @param value - what it provides
 * @returns a binding for `ContextStack`
 */
export function bind<T>(context: Context<T>, value: T): Binding {
  return [context as unknown as Context<never>, value]
}

/**
 * Provides several contexts at once, the first binding outermost: no staircase of providers.
 *
 * @param props.bindings - the contexts with their values, in a fixed order
 * @param props.children - what reads them
 */
export function ContextStack({ bindings, children }: { bindings: Binding[]; children: ReactNode }) {
  return bindings.reduceRight<ReactNode>(
    (inner, [context, value]) => <context.Provider value={value as never}>{inner}</context.Provider>,
    children
  )
}
