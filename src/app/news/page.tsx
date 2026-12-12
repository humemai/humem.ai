import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { getAllNewsPosts } from "@/lib/news-posts";
import { NewsIndexSection } from "./news-index";
import styles from "./news.module.css";

export const metadata: Metadata = {
  title: "News",
  description: "News from HumemAI across engineering, research, releases, tutorials, and benchmarks.",
};

export default function NewsPage() {
  const posts = getAllNewsPosts();

  return (
    <main className={styles.page}>
      <PageHero
        eyebrow="News"
        title="News and updates."
        intro="Recent writing, releases, research, and benchmark updates from HumemAI."
        imageSrc="/images/site/news-writing-and-research.png"
        imageAlt="Illustration representing HumemAI news, research updates, and structured knowledge"
        titleVariant="feature"
      />

      <NewsIndexSection posts={posts} />
    </main>
  );
}
