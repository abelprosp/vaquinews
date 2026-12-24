// Notion signed file URLs expire after ~1h, so cache for less than that.
const CACHE = "public, s-maxage=60, stale-while-revalidate=120";

export async function GET(req: Request) {
  const { NOTION_TOKEN: token, NOTION_SOURCE_ID: id } =
    process.env;
  if (!token || !id) {
    console.error("[posts] NOTION_TOKEN ou NOTION_SOURCE_ID ausente");
    return Response.json({ error: true }, { status: 503 });
  }
  async function request(path: string, body?: object) {
    const res = await fetch("https://api.notion.com/v1/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        "Notion-Version": "2025-09-03",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw Error("Notion " + res.status);
    return (await res.json()) as any;
  }
  try {
    if (!id || !token) throw Error();
    const pages: any[] = [];
    let cursor;
    do {
      const result = await request("data_sources/" + id + "/query", {
        filter: { property: "Publicado", checkbox: { equals: true } },
        sorts: [{ property: "Data", direction: "descending" }],
        start_cursor: cursor,
      });
      pages.push(...result.results);
      cursor = result.next_cursor;
    } while (cursor);
    const plain = (items: any[]) =>
      items?.map((i) => i.plain_text).join("") || "";
    const summaryLimit = 210;
    const posts = pages.map((p) => {
      const f = p.properties;
      const summary = plain(f.Resumo?.rich_text).trim();
      return {
        id: p.id,
        title: plain(f["Título"]?.title),
        cat: f.Editoria?.select?.name || "Negócios",
        summary: summary.length > summaryLimit
          ? summary.slice(0, summaryLimit).replace(/\s+\S*$/, "").trimEnd() + "…"
          : summary,
        date: f.Data?.date?.start || p.created_time,
        image: p.cover?.external?.url || p.cover?.file?.url || "/agro.jpg",
        author: plain(f.Autor?.rich_text) || "Redação VAQUI News",
      };
    });
    const key = new URL(req.url).searchParams.get("id");
    if (key) {
      const cover = posts.find((post) => post.id === key)?.image;
      const page = pages.find((p) => p.id === key);
      if (!page)
        return Response.json(null, { status: 404 });
      const article = plain(page.properties.Artigo?.rich_text).trim();
      const lines = article ? article.split(/\n+/).filter((line) => line.trim()) : [];
      do {
        const data = await request(
          "blocks/" +
            key +
            "/children?page_size=100" +
            (cursor ? "&start_cursor=" + encodeURIComponent(cursor) : ""),
        );
        for (const b of data.results) {
          const v = b[b.type];
          if (v.rich_text && !article) {
            const paragraph = plain(v.rich_text);
            if (paragraph.trim()) lines.push(paragraph);
          }
          else if (b.type === "image") {
            const image = v.file?.url || v.external?.url;
            if (!image) continue;
            // The welcome article also contains a separate upload of its cover.
            const isWelcomeCoverCopy =
              cover?.includes("/Vale5_G_d8196c79f4.jpg") &&
              new URL(image).pathname.endsWith("/f1565ce1-31d5-4c9c-b61b-57b476ed5ba2/image.png");
            const isSameImage =
              cover && image.split("?")[0] === cover.split("?")[0];
            if (!isSameImage && !isWelcomeCoverCopy) lines.push("img:" + image);
          }
        }
        cursor = data.next_cursor;
      } while (cursor);
      const legacySummary = plain(page.properties.Resumo?.rich_text).trim();
      if (lines.every((line) => line.startsWith("img:https://")) && legacySummary.length > summaryLimit) {
        lines.unshift(legacySummary);
      }
      return Response.json(lines, { headers: { "Cache-Control": CACHE } });
    }
    return Response.json(posts, { headers: { "Cache-Control": CACHE } });
  } catch (err) {
    console.error("[posts] falha ao consultar o Notion", err);
    return Response.json({ error: true }, { status: 502 });
  }
}
