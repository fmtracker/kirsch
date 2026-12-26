/**
 * Where pictures in an "About me" may come from. Someone who put one on a server of their own would
 * see the address of everyone who opens the profile, so only hosts whose logs they cannot read.
 */
export const imageHosts: `https://${string}.${string}`[] = [
  "https://i.imgur.com",
  "https://i.ibb.co",
  "https://files.catbox.moe",
  "https://i.postimg.cc",
  "https://media.giphy.com",
  "https://i.giphy.com",
  "https://media.tenor.com",
  "https://media1.tenor.com",
  "https://c.tenor.com",
  "https://upload.wikimedia.org",
  "https://i.scdn.co",
  "https://img.shields.io",
];
