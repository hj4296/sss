import { useEffect } from 'react'
import { SITE } from '../config/site'

interface Meta {
  title: string
  description: string
  path: string
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

/** 페이지별 제목·설명·정규 주소 (검색 노출용) */
export function useDocumentMeta({ title, description, path }: Meta) {
  useEffect(() => {
    const fullTitle = `${title} · ${SITE.name}`
    document.title = fullTitle
    setMeta('meta[name="description"]', 'name', 'description', description)
    setMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle)
    setMeta('meta[property="og:description"]', 'property', 'og:description', description)
    setMeta('meta[property="og:url"]', 'property', 'og:url', `${SITE.url}${path}`)
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'canonical'
      document.head.appendChild(link)
    }
    link.href = `${SITE.url}${path}`
  }, [title, description, path])
}
