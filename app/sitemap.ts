import type { MetadataRoute } from 'next';
import { getAllQuestionParams, getTopicsWithCounts } from '@/lib/db/queries';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const [topics, questions] = await Promise.all([
    getTopicsWithCounts(),
    getAllQuestionParams(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/search`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${baseUrl}/revise`, changeFrequency: 'weekly', priority: 0.7 },
  ];

  const topicRoutes: MetadataRoute.Sitemap = topics.map((t) => ({
    url: `${baseUrl}/topics/${t.slug}`,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const questionRoutes: MetadataRoute.Sitemap = questions.map((q) => ({
    url: `${baseUrl}/q/${q.id}/${q.slug}`,
    changeFrequency: 'monthly',
    priority: 0.9,
  }));

  return [...staticRoutes, ...topicRoutes, ...questionRoutes];
}
