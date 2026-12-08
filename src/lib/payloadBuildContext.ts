type BuildContextEnv = Record<string, string | undefined>

export function isPayloadBuildContext(
  env: BuildContextEnv = process.env,
  argv: string[] = process.argv,
): boolean {
  const lifecycleEvent = env.npm_lifecycle_event ?? ''

  return (
    lifecycleEvent === 'build' ||
    env.BEMOAT_BUILD_CONTEXT === 'opennext-next-build' ||
    env.NEXT_PHASE === 'phase-production-build' ||
    argv.some((value) => /build$/.test(value))
  )
}
