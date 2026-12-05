import type { SourceId, SourceMetadata } from '../types/index.js';

export const DISCLAIMER = {
  vi: 'Dữ liệu được thu thập tự động từ trang web công khai và chỉ mang tính tham khảo. API này hoạt động hoàn toàn độc lập, không đại diện cho bất kỳ doanh nghiệp hay cơ quan nhà nước nào.',
  en: 'Data is automatically collected from public websites for reference purposes only. This API operates independently and does not represent any company or government agency.',
} as const;

export const SOURCES: Record<SourceId, SourceMetadata> = {
  petrolimex: {
    id: 'petrolimex',
    label: 'Petrolimex',
    shortCode: 'PLX',
    url: 'https://www.petrolimex.com.vn',
    isMirror: false,
  },
  kv2_petrolimex: {
    id: 'kv2_petrolimex',
    label: 'Petrolimex KV2',
    shortCode: 'KV2',
    url: 'https://kv2.petrolimex.com.vn',
    isMirror: true,
    mirrorOf: 'petrolimex',
  },
  saigon_petrolimex: {
    id: 'saigon_petrolimex',
    label: 'Petrolimex Sài Gòn',
    shortCode: 'PLX-SG',
    url: 'https://saigon.petrolimex.com.vn',
    isMirror: true,
    mirrorOf: 'petrolimex',
  },
  vungtau_petrolimex: {
    id: 'vungtau_petrolimex',
    label: 'Petrolimex Vũng Tàu',
    shortCode: 'PLX-VT',
    url: 'https://vungtau.petrolimex.com.vn',
    isMirror: true,
    mirrorOf: 'petrolimex',
  },
  pvoil: {
    id: 'pvoil',
    label: 'PVOil',
    shortCode: 'PVO',
    url: 'https://www.pvoil.com.vn/tin-gia-xang-dau',
    isMirror: false,
  },
  mipec: {
    id: 'mipec',
    label: 'Mipec',
    shortCode: 'MIP',
    url: 'https://www.mipec.com.vn/pages/gia-xang-dau-ban-le',
    isMirror: false,
  },
  comeco: {
    id: 'comeco',
    label: 'COMECO',
    shortCode: 'COM',
    url: 'https://comeco.vn',
    isMirror: false,
  },
  saigonpetro: {
    id: 'saigonpetro',
    label: 'Saigon Petro',
    shortCode: 'SGP',
    url: 'https://saigonpetro.com.vn/ban-le-xang-dau',
    isMirror: false,
  },
  petrotimes: {
    id: 'petrotimes',
    label: 'Petro Times',
    shortCode: 'PTT',
    url: 'https://petrotimesgroup.com',
    isMirror: false,
  },
  webgia: {
    id: 'webgia',
    label: 'WebGia (Mirror)',
    shortCode: 'WEG',
    url: 'https://webgia.com/gia-xang-dau/petrolimex/',
    isMirror: false,
  },
  giaxanghomnay: {
    id: 'giaxanghomnay',
    label: 'GiaXangHomNay',
    shortCode: 'GXH',
    url: 'https://giaxanghomnay.com',
    isMirror: false,
  },
  luatvietnam: {
    id: 'luatvietnam',
    label: 'LuatVietnam',
    shortCode: 'LVN',
    url: 'https://luatvietnam.vn/bang-gia-xang-dau-hom-nay.html',
    isMirror: false,
  },
};

export const SOURCE_IDS = Object.keys(SOURCES) as SourceId[];

export const PETROLIMEX_MIRRORS: readonly SourceId[] = [
  'kv2_petrolimex',
  'saigon_petrolimex',
  'vungtau_petrolimex',
];

export const INDEPENDENT_SOURCES: readonly SourceId[] = SOURCE_IDS.filter(
  (id) => !SOURCES[id].isMirror
);

export function isValidSourceId(value: string): value is SourceId {
  return Object.prototype.hasOwnProperty.call(SOURCES, value);
}

/** Standard display order for Vietnamese retail fuel products. */
export const FUEL_ORDER: readonly string[] = [
  'xăng ron 95-v',
  'xăng e10 ron 95-v',
  'xăng ron 95-iii',
  'xăng e10 ron 95-iii',
  'xăng e5 ron 92-ii',
  'do 0,001s-v',
  'do 0,05s-ii',
  'dầu hỏa 2-k',
];
