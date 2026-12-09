import { getCollection } from 'astro:content';

export async function getPosts(category?: 'tech' | 'personal') {
  const posts = await getCollection('blog', ({ data }) => !data.draft && (!category || data.category === category));
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getProjects() {
  const projects = await getCollection('projects');
  return projects.sort((a, b) => a.data.order - b.data.order);
}
