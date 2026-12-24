import request from '../utils/request'

export interface ArticleItem {
  id: number
  title: string
  summary: string
  content: string
  cover: string
  categoryId: number
  viewCount: number
  isTop: boolean
  status: boolean
  createTime: string
  updateTime: string
  category: { id: number; name: string; slug: string; description: string; sort: number } | null
  tags: { id: number; name: string; color: string }[]
}

export interface PageResult<T> {
  total: number
  page: number
  size: number
  records: T[]
}

export interface ArticleQuery {
  page?: number
  size?: number
  keyword?: string
  categoryId?: number
  tagId?: number
  tagIds?: string
}

export const getArticles = (params?: ArticleQuery) =>
  request.get<any, PageResult<ArticleItem>>('/articles', { params })

export const getArticleDetail = (id: number, silent = false) =>
  request.get<any, ArticleItem>(`/articles/${id}`, { params: { _t: Date.now() }, silent })

export const getAdminArticles = (params?: ArticleQuery & { status?: boolean }) =>
  request.get<any, PageResult<ArticleItem>>('/admin/articles', { params })

export const getAdminArticleDetail = (id: number, silent = false) =>
  request.get<any, ArticleItem>(`/admin/articles/${id}`, { params: { _t: Date.now() }, silent })

export const createArticle = (data: any) =>
  request.post<any, { id: number }>('/admin/articles', data)

export const updateArticle = (id: number, data: any) =>
  request.put(`/admin/articles/${id}`, data)

export const deleteArticle = (id: number) =>
  request.delete(`/admin/articles/${id}`)

export const importArticle = (file: File): Promise<number> => {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<any, number>('/admin/articles/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export interface ArticleImportItemVO {
  articleId?: number
  title?: string
  originalFilename: string
  success: boolean
  errorMessage?: string
}

export interface ArticleImportVO {
  totalCount: number
  successCount: number
  failCount: number
  records: ArticleImportItemVO[]
}

/**
 * 批量上传并导入 Markdown 文章
 */
export const importArticlesBatch = (
  files: File[],
  defaultCategoryId?: number
): Promise<ArticleImportVO> => {
  const formData = new FormData()
  files.forEach((file) => formData.append('files', file))
  if (defaultCategoryId !== undefined && defaultCategoryId !== null) {
    formData.append('defaultCategoryId', defaultCategoryId.toString())
  }
  return request.post<any, ArticleImportVO>('/admin/articles/import-md', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

// 已在前端 AdminArticleForm.vue 实现：博客草稿自动本地缓存（localStorage）
// 已在前端 AdminArticleForm.vue 实现：直接粘贴/手写发布时自动生成本地 .md 文档下载留档

