import type { Branch, Stem } from "./types.js";

export const STEM_PINYIN: Record<Stem, string> = {
  甲: "jiǎ",
  乙: "yǐ",
  丙: "bǐng",
  丁: "dīng",
  戊: "wù",
  己: "jǐ",
  庚: "gēng",
  辛: "xīn",
  壬: "rén",
  癸: "guǐ",
};

export const BRANCH_PINYIN: Record<Branch, string> = {
  子: "zǐ",
  丑: "chǒu",
  寅: "yín",
  卯: "mǎo",
  辰: "chén",
  巳: "sì",
  午: "wǔ",
  未: "wèi",
  申: "shēn",
  酉: "yǒu",
  戌: "xū",
  亥: "hài",
};
