let configPromise: Promise<void> | null = null

/**
 * 懒加载并初始化 md-editor-v3 的全局扩展配置（注入本地 mermaid 实例，避免首屏加载 mermaid 与编辑器核心）
 */
export function ensureMdConfig(): Promise<void> {
  if (!configPromise) {
    configPromise = Promise.all([
      import('md-editor-v3'),
      import('mermaid'),
    ])
      .then(([{ config }, { default: mermaid }]) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          fontFamily: 'inherit',
        })

        config({
          editorExtensions: {
            mermaid: {
              instance: mermaid,
            },
          },
          mermaidConfig(base) {
            return {
              ...base,
              startOnLoad: false,
              securityLevel: 'strict',
            }
          },
        })
      })
      .catch((err) => {
        configPromise = null
        throw err
      })
  }
  return configPromise
}
