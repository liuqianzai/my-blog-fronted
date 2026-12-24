import request from '../utils/request'

export interface Category {
  id: number
  name: string
  slug: string
  description: string
  sort: number
  createTime: string
  updateTime: string
}

/**
 * 分类下关联标签统计 VO
 * blog_tag：id、name、color
 * 计算/逻辑/其他：articleCount
 */
export interface CategoryTagVO {
  id: number
  name: string
  color: string
  articleCount: number
}

export const getCategories = () =>
  request.get<any, Category[]>('/categories')

export const getCategoryDetail = (id: number) =>
  request.get<any, Category>(`/categories/${id}`)

export const getCategoryTags = (id: number) =>
  request.get<any, CategoryTagVO[]>(`/categories/${id}/tags`)

export const createCategory = (data: Partial<Category>) =>
  request.post<any, Category>('/categories', data)

export const updateCategory = (id: number, data: Partial<Category>) =>
  request.put(`/categories/${id}`, data)

export const deleteCategory = (id: number) =>
  request.delete(`/categories/${id}`)
