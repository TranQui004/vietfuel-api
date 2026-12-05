import type { ProvinceScraperResult, ScraperResult, SourceId } from '../types/index.js';
import { scrapeComeco } from './comeco.js';
import { scrapeGiaxanghomnay, scrapeProvincePrice } from './giaxanghomnay.js';
import { scrapeLuatVietnam } from './luatvietnam.js';
import { scrapeMipec } from './mipec.js';
import { scrapePetrolimex } from './petrolimex.js';
import { scrapePetrotimes } from './petrotimes.js';
import { scrapePVOil } from './pvoil.js';
import { scrapeSaigonPetro } from './saigonpetro.js';
import { scrapeWebGia } from './webgia.js';

export type SourceScraperFn = () => Promise<ScraperResult>;

export const SOURCE_SCRAPERS: Partial<Record<SourceId, SourceScraperFn>> = {
  petrolimex: scrapePetrolimex,
  pvoil: scrapePVOil,
  mipec: scrapeMipec,
  comeco: scrapeComeco,
  saigonpetro: scrapeSaigonPetro,
  petrotimes: scrapePetrotimes,
  webgia: scrapeWebGia,
  giaxanghomnay: scrapeGiaxanghomnay,
  luatvietnam: scrapeLuatVietnam,
};

export {
  scrapeComeco,
  scrapeGiaxanghomnay,
  scrapeLuatVietnam,
  scrapeMipec,
  scrapePetrolimex,
  scrapePetrotimes,
  scrapeProvincePrice,
  scrapePVOil,
  scrapeSaigonPetro,
  scrapeWebGia,
};

export type ProvinceScraperFn = (slug: string) => Promise<ProvinceScraperResult>;
