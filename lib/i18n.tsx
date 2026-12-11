'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { characters, type CharacterId } from './characters'

/* -------------------------------------------------------------------------- */
/*  Locale                                                                    */
/* -------------------------------------------------------------------------- */

export type Locale = 'en' | 'vi'

export const LOCALES: Locale[] = ['en', 'vi']

/** Shared with `public/intro.js`, which uses the same namespace. */
export const LOCALE_STORAGE_KEY = 'four-of-a-kind:locale'

/* -------------------------------------------------------------------------- */
/*  Copy shape                                                                */
/* -------------------------------------------------------------------------- */

/** Everything the deck says about one character, in one language. */
export type SlideCopy = {
  name: string
  tagline: string
  caption: [string, string]
  body: string
  frontCap: string
  backCaption: string
}

export type LabelKey =
  | 'all'
  | 'high'
  | 'medium'
  | 'someday'
  | 'dreaming'
  | 'booked'
  | 'visited'

export type Copy = {
  slides: Record<CharacterId, SlideCopy>
  labels: Record<LabelKey, string>
  chrome: {
    allFriends: string
    openMenu: string
    language: string
    nextSlide: string
    gifts: string
    travels: string
    madeBy: string
    /** aria-label while ambient motion is running. */
    calmOn: string
    /** aria-label while ambient motion is paused. */
    calmOff: string
    localeName: Record<Locale, string>
    openWishlist: (name: string) => string
    slideStatus: (index: number, total: number, name: string) => string
  }
  dialogs: {
    close: string
    friendsTitle: string
    friendsBody: string
    counts: (gifts: number, travels: number) => string
    whereTitle: string
    whereBody: string
    groupList: string
    groupListSub: string
    hintTouch: string
    hintPointer: string
  }
  panel: {
    travelsName: string
    travelsHeading: string
    travelsTagline: string
    sharedList: string
    personalList: string
    ownershipAnyone: string
    ownershipReadOnly: string
    ownershipOpen: string
    ownershipOnlyThem: string
    tabGifts: string
    tabTravels: string
    whichList: string
    refresh: string
    closePanel: string
    backToFriends: string
    discard: string
    newGift: string
    newDestination: string
    addGift: string
    addDestination: string
    cancelNewGift: string
    cancelNewDestination: string
    readOnly: string
    wishlistName: string
    characterWishlist: (name: string) => string
    count: (n: number) => string
    saved: (name: string) => string
    demoNote: string
    errorLoad: string
    errorRemove: string
  }
  empty: {
    nothingHere: string
    noGifts: string
    noTrips: string
    tryFilter: string
    readOnlyNote: string
    firstTrip: string
    firstGift: string
    showAll: string
    addOne: string
  }
  form: {
    whereTo: string
    whatLove: string
    wherePlaceholder: string
    whatPlaceholder: string
    status: string
    when: string
    budget: string
    budgetPlaceholder: string
    vibe: string
    vibePlaceholder: string
    priority: string
    link: string
    imageUrl: string
    note: string
    noteTravelPlaceholder: string
    noteGiftPlaceholder: string
    saving: string
    submit: string
    cancel: string
  }
  item: {
    openLink: (name: string) => string
    remove: (name: string) => string
  }
  polaroid: {
    flipToBack: (name: string) => string
    flipToFront: (name: string) => string
    portraitAlt: (name: string) => string
    groupAlt: string
  }
}

/* -------------------------------------------------------------------------- */
/*  English                                                                   */
/* -------------------------------------------------------------------------- */

/** Derived from `lib/characters.ts` so the two can never drift apart. */
const EN_SLIDES = Object.fromEntries(
  characters.map((character) => [
    character.id,
    {
      name: character.name,
      tagline: character.tagline,
      caption: character.caption,
      body: character.body,
      frontCap: character.frontCap,
      backCaption: character.backCaption,
    },
  ]),
) as Record<CharacterId, SlideCopy>

const EN: Copy = {
  slides: EN_SLIDES,
  labels: {
    all: 'All',
    high: 'High priority',
    medium: 'Dreaming',
    someday: 'Someday',
    dreaming: 'Dreaming',
    booked: 'Booked',
    visited: 'Visited',
  },
  chrome: {
    allFriends: 'All friends',
    openMenu: 'Open menu',
    language: 'Language',
    nextSlide: 'Next slide',
    gifts: 'Gifts',
    travels: 'Travels',
    madeBy: 'Made by wh1skeyy',
    calmOn: 'Calm the ambient motion',
    calmOff: 'Resume ambient motion',
    localeName: { en: 'English', vi: 'Tiếng Việt' },
    openWishlist: (name) => `Open ${name}\u2019s wishlist`,
    slideStatus: (index, total, name) => `Slide ${index} of ${total}: ${name}`,
  },
  dialogs: {
    close: 'Close',
    friendsTitle: 'All friends',
    friendsBody: 'Four lists in one place. Tap a polaroid to walk over.',
    counts: (gifts, travels) => `${gifts} gifts \u00b7 ${travels} travels`,
    whereTitle: 'Where to?',
    whereBody: 'Jump to a friend, or open the one list you all share.',
    groupList: 'Our travels',
    groupListSub: 'Where we go together',
    hintTouch:
      'Drag the polaroid sideways \u2014 either way \u2014 to turn it over. The group photo lives on the back.',
    hintPointer:
      'Click the polaroid to turn it over \u2014 the group photo lives on the back.',
  },
  panel: {
    travelsName: 'Travels',
    travelsHeading: 'Our travels',
    travelsTagline: 'Where we go together',
    sharedList: 'Shared list',
    personalList: 'Personal list',
    ownershipAnyone: 'Anyone can add a stop',
    ownershipReadOnly: 'Read only for now',
    ownershipOpen: 'Open to everyone here',
    ownershipOnlyThem: 'Only they can edit it',
    tabGifts: 'Gifts',
    tabTravels: 'Travels',
    whichList: 'Which list',
    refresh: 'Refresh list',
    closePanel: 'Close panel',
    backToFriends: 'Back to friends',
    discard: 'Discard new item',
    newGift: 'New gift',
    newDestination: 'New destination',
    addGift: 'Add gift',
    addDestination: 'Add destination',
    cancelNewGift: 'Cancel new gift',
    cancelNewDestination: 'Cancel new destination',
    readOnly: 'Read only',
    wishlistName: 'Wishlist',
    characterWishlist: (name) => `${name}\u2019s wishlist`,
    count: (n) => `${n} ${n === 1 ? 'wish' : 'wishes'}`,
    saved: (name) => `${name} saved`,
    demoNote: 'Sample data \u2014 add Supabase keys to go live',
    errorLoad: 'Could not reach the wishlist',
    errorRemove: 'Could not remove that item',
  },
  empty: {
    nothingHere: 'Nothing here yet',
    noGifts: 'No gifts yet',
    noTrips: 'No trips yet',
    tryFilter: 'Try a different filter to see the rest of the list.',
    readOnlyNote: 'Nothing on this list yet \u2014 only they can add to it.',
    firstTrip: 'Dream up the first place you all want to go.',
    firstGift: 'Add the first thing you have been quietly wanting.',
    showAll: 'Show all',
    addOne: 'Add one',
  },
  form: {
    whereTo: 'Where to?',
    whatLove: 'What would you love?',
    wherePlaceholder: 'Kyoto in spring',
    whatPlaceholder: 'A very soft blanket',
    status: 'Status',
    when: 'When',
    budget: 'Budget',
    budgetPlaceholder: '$1,200',
    vibe: 'Vibe',
    vibePlaceholder: 'food, hiking',
    priority: 'Priority',
    link: 'Link',
    imageUrl: 'Image URL',
    note: 'Note',
    noteTravelPlaceholder: 'Cherry blossoms, tiny caf\u00e9s\u2026',
    noteGiftPlaceholder: 'Size, colour, or why you want it',
    saving: 'Saving\u2026',
    submit: 'Add to list',
    cancel: 'Cancel',
  },
  item: {
    openLink: (name) => `Open link for ${name}`,
    remove: (name) => `Remove ${name}`,
  },
  polaroid: {
    flipToBack: (name) => `Flip ${name}'s polaroid to the group photo`,
    flipToFront: (name) => `Flip ${name}'s polaroid back to the portrait`,
    portraitAlt: (name) => `${name}, photographed`,
    groupAlt: 'The four of them, together',
  },
}

/* -------------------------------------------------------------------------- */
/*  Tiếng Việt                                                                */
/* -------------------------------------------------------------------------- */

const VI: Copy = {
  slides: {
    bunny: {
      name: 'Thỏ',
      tagline: 'Ngọt ngào & tò mò',
      caption: ['Gốm, vải lanh, và', 'sớm mai nắng nhẹ.'],
      body: 'Những món mềm mại, hữu ích — không ồn ào, không vội vã.',
      frontCap: 'Thỏ, 2026',
      backCaption: 'Những món đồ nhỏ xinh và sớm mai yên ả.',
    },
    fox: {
      name: 'Cáo',
      tagline: 'Khéo léo & tinh nghịch',
      caption: ['Sổ tay bọc sáp và', 'lạc lối trong đêm.'],
      body: 'Đường mòn, cà phê đậm, và bất cứ thứ gì gấp gọn hay nấu ngon.',
      frontCap: 'Cáo, 2026',
      backCaption: 'Những lối thu ấm và cà phê đêm khuya.',
    },
    golden: {
      name: 'Cún',
      tagline: 'Trung thành & vui vẻ',
      caption: ['Đi dạo thật lâu,', 'đồ ăn vặt, bạn hiền.'],
      body: 'Đồ ăn, những bước đi dài, và mọi việc vui hơn khi có đủ bốn người.',
      frontCap: 'Cún, 2026',
      backCaption: 'Những bước đi dài, đồ ăn vặt, và mọi chú cún ngoan.',
    },
    cat: {
      name: 'Mèo',
      tagline: 'Khôn ngoan & bí ẩn',
      caption: ['Đèn đồng và chỗ', 'ngồi đẹp nhất nhà.'],
      body: 'Ánh đèn ấm, góc yên tĩnh, một tách trà đúng điệu — giữ mãi nhiều năm.',
      frontCap: 'Mèo, 2026',
      backCaption: 'Góc yên tĩnh và chỗ ngồi đẹp nhất nhà.',
    },
  },
  labels: {
    all: 'Tất cả',
    high: 'Ưu tiên cao',
    medium: 'Đang mơ',
    someday: 'Một ngày nào đó',
    dreaming: 'Đang mơ',
    booked: 'Đã đặt',
    visited: 'Đã đi',
  },
  chrome: {
    allFriends: 'Cả nhóm',
    openMenu: 'Mở menu',
    language: 'Ngôn ngữ',
    nextSlide: 'Trang tiếp theo',
    gifts: 'Quà tặng',
    travels: 'Chuyến đi',
    madeBy: 'Làm bởi wh1skeyy',
    calmOn: 'Tắt chuyển động nền',
    calmOff: 'Bật lại chuyển động nền',
    localeName: { en: 'English', vi: 'Tiếng Việt' },
    openWishlist: (name) => `Mở danh sách của ${name}`,
    slideStatus: (index, total, name) => `Trang ${index}/${total}: ${name}`,
  },
  dialogs: {
    close: 'Đóng',
    friendsTitle: 'Cả nhóm',
    friendsBody: 'Bốn danh sách trong một chỗ. Chạm vào ảnh để ghé thăm.',
    counts: (gifts, travels) => `${gifts} món quà \u00b7 ${travels} chuyến đi`,
    whereTitle: 'Đi đâu nhỉ?',
    whereBody: 'Ghé một người bạn, hoặc mở danh sách chung của cả nhóm.',
    groupList: 'Chuyến đi của nhóm',
    groupListSub: 'Nơi cả nhóm cùng đến',
    hintTouch:
      'Kéo ảnh sang ngang — hướng nào cũng được — để lật mặt sau. Ảnh cả nhóm nằm ở đó.',
    hintPointer: 'Bấm vào ảnh để lật mặt sau — ảnh cả nhóm nằm ở đó.',
  },
  panel: {
    travelsName: 'Chuyến đi',
    travelsHeading: 'Chuyến đi của nhóm',
    travelsTagline: 'Nơi cả nhóm cùng đến',
    sharedList: 'Danh sách chung',
    personalList: 'Danh sách riêng',
    ownershipAnyone: 'Ai cũng có thể thêm điểm dừng',
    ownershipReadOnly: 'Tạm thời chỉ đọc',
    ownershipOpen: 'Mở cho cả nhóm',
    ownershipOnlyThem: 'Chỉ họ được sửa',
    tabGifts: 'Quà tặng',
    tabTravels: 'Chuyến đi',
    whichList: 'Chọn danh sách',
    refresh: 'Tải lại danh sách',
    closePanel: 'Đóng bảng',
    backToFriends: 'Về danh sách của nhóm',
    discard: 'Bỏ mục mới',
    newGift: 'Quà mới',
    newDestination: 'Điểm đến mới',
    addGift: 'Thêm quà',
    addDestination: 'Thêm điểm đến',
    cancelNewGift: 'Hủy quà mới',
    cancelNewDestination: 'Hủy điểm đến mới',
    readOnly: 'Chỉ đọc',
    wishlistName: 'Danh sách',
    characterWishlist: (name) => `Danh sách của ${name}`,
    count: (n) => `${n} điều ước`,
    saved: (name) => `Đã lưu ${name}`,
    demoNote: 'Dữ liệu mẫu — thêm khóa Supabase để dùng thật',
    errorLoad: 'Không tải được danh sách',
    errorRemove: 'Không xóa được mục đó',
  },
  empty: {
    nothingHere: 'Chưa có gì ở đây',
    noGifts: 'Chưa có món quà nào',
    noTrips: 'Chưa có chuyến đi nào',
    tryFilter: 'Thử bộ lọc khác để xem phần còn lại của danh sách.',
    readOnlyNote: 'Danh sách này còn trống — chỉ họ mới thêm được.',
    firstTrip: 'Nghĩ ra nơi đầu tiên cả nhóm muốn đến.',
    firstGift: 'Thêm món đầu tiên bạn vẫn thầm mong.',
    showAll: 'Xem tất cả',
    addOne: 'Thêm một mục',
  },
  form: {
    whereTo: 'Đi đâu nhỉ?',
    whatLove: 'Bạn thích món gì?',
    wherePlaceholder: 'Kyoto mùa xuân',
    whatPlaceholder: 'Một chiếc chăn thật mềm',
    status: 'Trạng thái',
    when: 'Khi nào',
    budget: 'Ngân sách',
    budgetPlaceholder: '1.200.000₫',
    vibe: 'Không khí',
    vibePlaceholder: 'đồ ăn, leo núi',
    priority: 'Ưu tiên',
    link: 'Liên kết',
    imageUrl: 'URL hình ảnh',
    note: 'Ghi chú',
    noteTravelPlaceholder: 'Hoa anh đào, quán nhỏ xinh…',
    noteGiftPlaceholder: 'Kích cỡ, màu, hoặc lý do bạn thích',
    saving: 'Đang lưu…',
    submit: 'Thêm vào danh sách',
    cancel: 'Hủy',
  },
  item: {
    openLink: (name) => `Mở liên kết cho ${name}`,
    remove: (name) => `Xóa ${name}`,
  },
  polaroid: {
    flipToBack: (name) => `Lật ảnh của ${name} sang ảnh cả nhóm`,
    flipToFront: (name) => `Lật ảnh của ${name} về chân dung`,
    portraitAlt: (name) => `${name}, ảnh chụp`,
    groupAlt: 'Bốn người họ, bên nhau',
  },
}

export const copy: Record<Locale, Copy> = { en: EN, vi: VI }

/* -------------------------------------------------------------------------- */
/*  Provider                                                                  */
/* -------------------------------------------------------------------------- */

type I18nValue = {
  locale: Locale
  setLocale: (next: Locale) => void
  t: Copy
  /** Status/priority chip text for a raw stored value. */
  label: (value?: string | null) => string
  /** Locale-aware short date, e.g. "12 Mar" / "12 thg 3". */
  formatDate: (value?: string | null) => string
}

const I18nContext = createContext<I18nValue | null>(null)

function makeLabel(t: Copy) {
  return (value?: string | null) => {
    if (!value) return ''
    const key = value.toLowerCase()
    return key in t.labels ? t.labels[key as LabelKey] : value
  }
}

function makeDateFormat(locale: Locale) {
  const tag = locale === 'vi' ? 'vi-VN' : undefined
  return (value?: string | null) => {
    if (!value) return ''
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return value
    return parsed.toLocaleDateString(tag, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // The static export ships English, so the first paint matches the server.
  // A stored preference is applied right after mount.
  const [locale, setLocaleState] = useState<Locale>('en')

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    } catch {
      stored = null
    }
    if (stored === 'vi' || stored === 'en') setLocaleState(stored)
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next)
    } catch {
      // Private mode — the choice simply does not survive the session.
    }
  }, [])

  const value = useMemo<I18nValue>(() => {
    const t = copy[locale]
    return {
      locale,
      setLocale,
      t,
      label: makeLabel(t),
      formatDate: makeDateFormat(locale),
    }
  }, [locale, setLocale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside <LocaleProvider>')
  return value
}
