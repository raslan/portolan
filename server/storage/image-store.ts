import type { Database } from "./database.ts";

export interface Image {
  /** Ends in the file type, such as .webp. */
  name: string;
  content: Uint8Array<ArrayBuffer>;
}

export interface ImageStore {
  /** Keeps an image. One with the same name is replaced. */
  save(image: Image): void;
  read(name: string): Image | undefined;
  remove(name: string): void;
}

export function openImages(database: Database): ImageStore {
  return {
    save({ name, content }) {
      database.prepare("INSERT OR REPLACE INTO images VALUES (?, ?)").run(name, content);
    },
    read(name) {
      const row = database.prepare("SELECT content FROM images WHERE name = ?").get(name);
      const content = row?.["content"];
      return content instanceof Uint8Array ? { name, content: new Uint8Array(content) } : undefined;
    },
    remove(name) {
      database.prepare("DELETE FROM images WHERE name = ?").run(name);
    },
  };
}
