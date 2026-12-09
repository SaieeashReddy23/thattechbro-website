import rss from '@astrojs/rss';
import { getPosts } from '../lib';
import { SITE } from '../site';

export async function GET(context) {
  const posts = await getPosts();
  return rss({
    title: 'ThatTechBro writing',
    description: 'Notes on websites, AI helpers and small business tech.',
    site: context.site ?? SITE.url,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: `/blog/${p.data.category}/${p.id}/`,
    })),
  });
}
