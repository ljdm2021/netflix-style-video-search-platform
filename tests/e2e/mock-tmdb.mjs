import { createServer } from "node:http";

/**
 * E2E 用本地 TMDB mock（端口 8788）：
 * playwright webServer 以 TMDB_BASE_URL=http://127.0.0.1:8788 启动 next start，
 * 使 RSC 直取与 /api/tmdb 代理全链路命中 mock —— E2E 不依赖真实 API Key 与外网。
 * 响应结构覆盖 zod schema 必需字段，多余字段会被 schema 剥离。
 */

const POSTER = "/e1dGoOmJvLOQuCbNT8F6MyBKoeF.jpg";

const movie = (id, title, extra = {}) => ({
  media_type: "movie",
  id,
  title,
  overview: `${title} 的剧情简介：一部用于端到端测试的影片。`,
  poster_path: POSTER,
  backdrop_path: POSTER,
  vote_average: 8.4,
  release_date: "1999-10-15",
  ...extra,
});

const tv = (id, name) => ({
  media_type: "tv",
  id,
  name,
  overview: `${name} 的剧情简介。`,
  poster_path: null,
  vote_average: 8.0,
  first_air_date: "2011-04-17",
});

const paged = (results, totalPages = 1) => ({
  page: 1,
  results,
  total_pages: totalPages,
  total_results: results.length,
});

const fightClub = movie(550, "Fight Club");

const detail = {
  ...fightClub,
  tagline: "Mischief. Mayhem. Soap.",
  runtime: 139,
  status: "Released",
  vote_count: 29_000,
  genres: [
    { id: 18, name: "剧情" },
    { id: 53, name: "惊悚" },
  ],
};

const credits = {
  cast: [
    { id: 819, name: "Edward Norton", character: "The Narrator", profile_path: null },
    { id: 287, name: "Brad Pitt", character: "Tyler Durden", profile_path: null },
    {
      id: 1283,
      name: "Helena Bonham Carter",
      character: "Marla Singer",
      profile_path: null,
    },
  ],
};

createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  const json = (data) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(data));
  };

  if (pathname === "/3/trending/all/week") {
    return json(
      paged([fightClub, movie(27205, "Inception"), tv(1399, "Game of Thrones")]),
    );
  }
  if (pathname === "/3/movie/popular") {
    return json(paged([movie(27205, "Inception"), movie(155, "The Dark Knight")]));
  }
  if (pathname === "/3/tv/popular") {
    return json(paged([tv(1399, "Game of Thrones")]));
  }
  if (pathname === "/3/movie/top_rated") {
    return json(paged([movie(680, "Pulp Fiction"), fightClub]));
  }
  if (pathname === "/3/search/multi") {
    return json(paged([fightClub, tv(1399, "Game of Thrones")], 2));
  }
  if (pathname === "/3/movie/550") return json(detail);
  if (pathname === "/3/movie/550/credits") return json(credits);
  if (pathname === "/3/movie/550/similar") {
    return json(paged([movie(674, "Fight Club Sequel Placeholder")]));
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "mock not found" }));
}).listen(8788, "127.0.0.1", () => {
  console.log("mock TMDB listening on http://127.0.0.1:8788");
});
