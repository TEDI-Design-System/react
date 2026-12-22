/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CalendarPickerView, ClockPickerView } from '@mui/x-date-pickers';
import type { MuiPickersAdapter } from '@mui/x-date-pickers/internals/models';

import type { DatepickerValue, TimePickerValue } from '../../../../src/community/components/form/pickers';

const ruPluralRules = new Intl.PluralRules('ru');

/**
 * Picks the Russian plural form for `count` (1 файл, 2 файла, 5 файлов; 21 → one, 11–14 → many).
 * Fractions (`other`) take the genitive singular, the same as `few`.
 */
const pluralizeRu = (count: number, forms: { one: string; few: string; many: string }): string => {
  const category = ruPluralRules.select(count);
  return category === 'one' ? forms.one : category === 'many' ? forms.many : forms.few;
};

type LabelBaseEntry = {
  description?: string;
  components?: string[];
};

type LabelStringEntry = LabelBaseEntry & {
  [TLang in TediLanguage]: string;
};

type LabelFunctionEntry<TArgs extends unknown[]> = LabelBaseEntry & {
  [TLang in TediLanguage]: LabelFunctionValue<TArgs>;
};

type ExtractLabelArgs<TArgs> = TArgs extends { [TLang in TediLanguage]: (...args: infer Args) => string }
  ? Args
  : never;

type HasConsistentArgs<TArgs> = TArgs extends { [TLang in TediLanguage]: (...args: any[]) => string }
  ? TArgs extends {
      et: (...args: infer ArgsEt) => string;
      en: (...args: infer ArgsEn) => string;
      ru: (...args: infer ArgsRu) => string;
    }
    ? ArgsEt extends ArgsEn
      ? ArgsEn extends ArgsRu
        ? ArgsRu extends ArgsEt
          ? true
          : false
        : false
      : false
    : false
  : true;

type TediValidatedLabels<TRecord> = {
  [TKey in keyof TRecord]: HasConsistentArgs<TRecord[TKey]> extends true
    ? TRecord[TKey] extends { [TLang in TediLanguage]: string }
      ? LabelStringEntry
      : TRecord[TKey] extends { [TLang in TediLanguage]: (...args: any[]) => string }
      ? LabelFunctionEntry<ExtractLabelArgs<TRecord[TKey]>>
      : never
    : never;
};

export type LabelFunctionValue<TArgs extends any[]> = (...args: TArgs) => string;
export type TediLanguage = 'et' | 'en' | 'ru';

export type TediLabelEntryRecord<TRecord> = {
  [TKey in keyof DefaultLabels]?: Partial<DefaultLabels[TKey]>;
} & TediValidatedLabels<TRecord>;

export type TediLabelValuesRecord = {
  [TKey in keyof DefaultLabels]?: DefaultLabels[TKey]['et'];
} & {
  [TKey: string]: string | LabelFunctionValue<any[]>;
};

const validateDefaultLabels = <TRecord extends TediValidatedLabels<TRecord>>(map: TRecord): TRecord => map;
export const validateLabelRecord = <TRecord extends TediLabelEntryRecord<TRecord>>(map: TRecord): TRecord => map;
export const validateLabelValues = <TRecord extends TediLabelValuesRecord>(map: TRecord): TRecord => map;

const muiTranslationsUrl =
  'https://github.com/mui/mui-x/blob/HEAD/packages/x-date-pickers/src/locales/utils/pickersLocaleTextApi.ts';

/**
 * Creates a map of default translations.
 * et, en and ru values must be of same type
 */
export const labelsMap = validateDefaultLabels({
  'tabs.more': {
    description: 'Label for the mobile overflow button in Tabs',
    components: ['Tabs'],
    et: 'Veel',
    en: 'More',
    ru: 'Ещё',
  },
  close: {
    description: 'Used for closing',
    components: ['Accordion', 'CloseButton', 'Collapse', 'Notification', 'FileUpload', 'Dropdown', 'Tooltip', 'Tabs'],
    et: 'Sulge',
    en: 'Close',
    ru: 'Закрыть',
  },
  splitPaneResize: {
    description: 'Accessible label for the SplitPane resize divider',
    components: ['SplitPane'],
    et: 'Muuda paanide suurust',
    en: 'Resize panes',
    ru: 'Изменить размер панелей',
  },
  leftPanel: {
    description: 'Accessible landmark label for the LeftPanel region',
    components: ['LeftPanel'],
    et: 'Külgpaneel',
    en: 'Side panel',
    ru: 'Боковая панель',
  },
  leftPanelOpen: {
    description: 'Accessible label for the LeftPanel reopen button shown when collapsed',
    components: ['LeftPanel'],
    et: 'Ava paneel',
    en: 'Open panel',
    ru: 'Открыть панель',
  },
  leftPanelClose: {
    description: 'Accessible label for the LeftPanel close button',
    components: ['LeftPanel'],
    et: 'Sulge paneel',
    en: 'Close panel',
    ru: 'Закрыть панель',
  },
  open: {
    description: 'Used for opening',
    components: ['Accordion', 'Collapse'],
    et: 'Ava',
    en: 'Open',
    ru: 'Открыть',
  },
  remove: {
    description: 'Used for removing',
    components: ['FileUpload'],
    et: 'Eemalda',
    en: 'Remove',
    ru: 'Удалить',
  },
  'multi-value-field.hidden-count': {
    description:
      'Accessible label for the overflow counter shown in single-row (`tagsDirection="row"`) mode, announcing how many selected values are hidden.',
    components: ['MultiValueField', 'DateField'],
    et: (count: number) => `Veel ${count}`,
    en: (count: number) => `${count} more`,
    ru: (count: number) => `Ещё ${count}`,
  },
  cancel: {
    description: 'For canceling an action',
    components: ['TableFilter'],
    et: 'Tühista',
    en: 'Cancel',
    ru: 'Отмена',
  },
  'date-field.modal-title': {
    description: 'Title of the mobile date-picker modal opened by DateField (single mode)',
    components: ['DateField'],
    et: 'Vali kuupäev',
    en: 'Pick a date',
    ru: 'Выберите дату',
  },
  'date-field.modal-title-range': {
    description: 'Title of the mobile date-picker modal opened by DateField in range mode',
    components: ['DateField'],
    et: 'Vali vahemik',
    en: 'Pick a date range',
    ru: 'Выберите период',
  },
  'date-field.modal-title-multiple': {
    description: 'Title of the mobile date-picker modal opened by DateField in multiple mode',
    components: ['DateField'],
    et: 'Vali kuupäevad',
    en: 'Pick dates',
    ru: 'Выберите даты',
  },
  'date-field.cancel': {
    description: 'Cancel button label inside the date-picker modal',
    components: ['DateField'],
    et: 'Tühista',
    en: 'Cancel',
    ru: 'Отмена',
  },
  'date-field.confirm': {
    description: 'Confirm button label inside the date-picker modal',
    components: ['DateField'],
    et: 'Kinnita',
    en: 'Confirm',
    ru: 'Подтвердить',
  },
  'time-field.modal-title': {
    description: 'Title of the mobile time-picker modal opened by TimeField',
    components: ['TimeField'],
    et: 'Kellaaeg',
    en: 'Time',
    ru: 'Время',
  },
  'time-field.open-picker': {
    description: 'Accessible name for the TimeField icon button that opens the time picker',
    components: ['TimeField'],
    et: 'Ava kellaajavalija',
    en: 'Open time picker',
    ru: 'Открыть выбор времени',
  },
  'time-field.cancel': {
    description: 'Cancel button label inside the time-picker modal',
    components: ['TimeField'],
    et: 'Tühista',
    en: 'Cancel',
    ru: 'Отмена',
  },
  'time-field.confirm': {
    description: 'Confirm button label inside the time-picker modal',
    components: ['TimeField'],
    et: 'Kinnita',
    en: 'Confirm',
    ru: 'Подтвердить',
  },
  clear: {
    description: 'For clearing a value',
    components: ['Select', 'TableFilter', 'TextField'],
    et: 'Tühjenda',
    en: 'Clear',
    ru: 'Очистить',
  },
  'filter.clear-selection': {
    description: 'Clear-selection action shown in the Filter dropdown',
    components: ['Filter'],
    et: 'Tühjenda valik',
    en: 'Clear selection',
    ru: 'Очистить выбор',
  },
  'filter.select-all': {
    description: 'Select-all checkbox shown in the multi-select Filter dropdown',
    components: ['Filter'],
    et: 'Vali kõik',
    en: 'Select all',
    ru: 'Выбрать все',
  },
  search: {
    description: 'For searching',
    components: ['TableFilter'],
    et: 'Otsi',
    en: 'Search',
    ru: 'Поиск',
  },
  required: {
    description: 'Required field',
    components: ['TableFilter'],
    et: 'Kohustuslik väli',
    en: 'Required field',
    ru: 'Обязательное поле',
  },
  'button-group.selected': {
    description: 'Visually-hidden suffix that marks the currently active item in a ButtonGroup mobile dropdown.',
    components: ['ButtonGroup'],
    et: 'Valitud',
    en: 'Selected',
    ru: 'Выбрано',
  },
  breadcrumbs: {
    description: 'Breadcrumbs navigation label',
    components: ['Breadcrumbs'],
    et: 'Jäljerida',
    en: 'Breadcrumbs',
    ru: 'Навигационная цепочка',
  },
  'breadcrumbs.show-more': {
    description: 'Accessible label for the collapsed-crumbs ellipsis button',
    components: ['Breadcrumbs'],
    et: 'Näita peidetud lehti',
    en: 'Show hidden pages',
    ru: 'Показать скрытые страницы',
  },
  'anchor.new-tab': {
    description: 'Label for when anchor opens in new tab',
    components: ['Anchor'],
    et: 'Avaneb uuel vahelehel',
    en: 'Opens in new tab',
    ru: 'Открывается в новой вкладке',
  },
  carousel: {
    description: 'Role description for the carousel region',
    components: ['Carousel'],
    et: 'karussell',
    en: 'carousel',
    ru: 'карусель',
  },
  'carousel.label': {
    description: 'Default accessible label for the carousel region',
    components: ['Carousel'],
    et: 'Karussell',
    en: 'Carousel',
    ru: 'Карусель',
  },
  'carousel.slide': {
    description: 'Live announcement when the carousel moves to another slide, e.g. "Slide 2 of 5"',
    components: ['Carousel'],
    et: (current: number, total: number) => `Slaid ${current} / ${total}`,
    en: (current: number, total: number) => `Slide ${current} of ${total}`,
    ru: (current: number, total: number) => `Слайд ${current} из ${total}`,
  },
  'carousel.slide-label': {
    description: 'Accessible label for a slide, e.g. "2 of 5"',
    components: ['Carousel'],
    et: (current: number, total: number) => `${current} / ${total}`,
    en: (current: number, total: number) => `${current} of ${total}`,
    ru: (current: number, total: number) => `${current} из ${total}`,
  },
  'carousel.slide-role-description': {
    description: 'Role description for a slide',
    components: ['Carousel'],
    et: 'slaid',
    en: 'slide',
    ru: 'слайд',
  },
  'carousel.slides': {
    description: 'Accessible label for the slide indicators group',
    components: ['Carousel'],
    et: 'Slaidid',
    en: 'Slides',
    ru: 'Слайды',
  },
  'carousel.move-back': {
    description: 'Accessible label for the previous-slide button',
    components: ['Carousel'],
    et: 'Eelmine slaid',
    en: 'Previous slide',
    ru: 'Предыдущий слайд',
  },
  'carousel.move-forward': {
    description: 'Accessible label for the next-slide button',
    components: ['Carousel'],
    et: 'Järgmine slaid',
    en: 'Next slide',
    ru: 'Следующий слайд',
  },
  'carousel.show-slide': {
    description: 'Accessible label for a slide indicator button, e.g. "Slide 3"',
    components: ['Carousel'],
    et: (slide: number) => `Slaid ${slide}`,
    en: (slide: number) => `Slide ${slide}`,
    ru: (slide: number) => `Слайд ${slide}`,
  },
  'skip-links.main-content': {
    description: 'Default label for the skip link that moves focus to the main content',
    components: ['SkipLinks'],
    et: 'Liigu edasi põhisisu juurde',
    en: 'Skip to main content',
    ru: 'Перейти к основному содержанию',
  },
  'header.toggle': {
    description: 'Label for header toggle on mobile',
    components: ['Header'],
    et: (isOpen: boolean) => (isOpen ? 'Sulge menüü' : 'Ava menüü'),
    en: (isOpen: boolean) => (isOpen ? 'Close menu' : 'Open menu'),
    ru: (isOpen: boolean) => (isOpen ? 'Закрыть меню' : 'Открыть меню'),
  },
  'header.settings': {
    description: 'Label for HeaderSettings Button',
    components: ['HeaderSettings'],
    et: 'Seaded',
    en: 'Settings',
    ru: 'Настройки',
  },
  'header.select-lang': {
    description: 'Label for HeaderLanguage label and Modal Heading',
    components: ['HeaderLanguage'],
    et: 'Keel',
    en: 'Language',
    ru: 'Язык',
  },
  'header.role-label': {
    description: 'Label for Role selection',
    components: ['HeaderRole'],
    et: 'Mina esindan:',
    en: 'I represent:',
    ru: 'я представляю:',
  },
  'header.role-selection': {
    description: 'Label for Role selection on mobile',
    components: ['HeaderRole'],
    et: 'Roll',
    en: 'Role',
    ru: 'Роль',
  },
  'header.role-selection.close': {
    description: 'Label for closing the Role selection on mobile when the selection view is expanded',
    components: ['HeaderRole'],
    et: 'Sulge',
    en: 'Close',
    ru: 'Закрыть',
  },
  'header.role-selection.search.label': {
    description: 'Label for search in Role selection',
    components: ['HeaderRole'],
    et: 'Otsi isikut',
    en: 'Search representative',
    ru: 'Найти представителя',
  },
  'header.role-selection.search.organizationLabel': {
    description: 'Label for organization search in Role selection',
    components: ['HeaderRole'],
    et: 'Otsi asutust',
    en: 'Search organization',
    ru: 'Найти организацию',
  },
  'header.role-selection.no-results': {
    description: 'Text shown when representative search yields no results',
    components: ['HeaderRole'],
    et: 'Esindajaid ei leitud',
    en: 'No representatives found',
    ru: 'Представители не найдены',
  },
  'header.login': {
    description: 'Label for login button',
    components: ['Header', 'HeaderLogin'],
    et: 'Sisene portaali',
    en: 'Log in',
    ru: 'Зайти на портал',
  },
  'header.login.mobile': {
    description: 'Label for login button (small)',
    components: ['Header', 'HeaderLogin'],
    et: 'Sisene',
    en: 'Log in',
    ru: 'Войти',
  },
  'header.logout': {
    description: 'Label for logout button',
    components: ['Header', 'HeaderLogout'],
    et: 'Logi välja',
    en: 'Log out',
    ru: 'Выйти',
  },
  'header.logout.mobile': {
    description: 'Label for logout button (small)',
    components: ['Header', 'HeaderLogout'],
    et: 'Välju',
    en: 'Log out',
    ru: 'Выйти',
  },
  'header.logo': {
    description: 'Alt Label for logo',
    components: ['Header'],
    et: 'Logo',
    en: 'Logo',
    ru: 'Логотип',
  },
  'header.search': {
    description: 'Label for search button',
    components: ['HeaderSearch'],
    et: 'Otsing',
    en: 'Search',
    ru: 'Поиск',
  },
  'header.profile': {
    description: 'Label for profile button',
    components: ['HeaderProfile'],
    et: 'Minu profiil',
    en: 'My profile',
    ru: 'Мой профиль',
  },
  'header.profile.mobile': {
    description: 'Label for profile button on mobile',
    components: ['HeaderProfile'],
    et: 'Profiil',
    en: 'Profile',
    ru: 'Профиль',
  },
  'file-upload.add': {
    description: 'Label for add file button',
    components: ['FileUpload'],
    et: 'Lisa manus',
    en: 'Add attachment',
    ru: 'Загрузить файл',
  },
  'file-upload.accept': {
    description: 'Default label for file extensions',
    components: ['FileUpload'],
    et: 'Lubatud faililaiendid:',
    en: 'Allowed file extensions:',
    ru: 'Разрешённые расширения файлов:',
  },
  'file-upload.max-size': {
    description: 'Default label for file size restriction',
    components: ['FileUpload'],
    et: 'Maksimaalne suurus:',
    en: 'Maximum size:',
    ru: 'Максимальный размер:',
  },
  'file-upload.size-rejected': {
    description: 'Error label for rejected size',
    components: ['FileUpload', 'FileDropzone'],
    et: (files: string, count?: string) =>
      count === '1' ? `Fail ${files} on liiga suur` : `Failid ${files} on liiga suured`,
    en: (files: string, count?: string) =>
      count === '1' ? `File ${files} is too large` : `Files ${files} are too large`,
    ru: (files: string, count?: string) =>
      count === '1' ? `Файл ${files} слишком велик` : `Файлы ${files} слишком велики`,
  },
  'file-upload.extension-rejected': {
    description: 'Error label for rejected extension',
    components: ['FileUpload', 'FileDropzone'],
    et: (files: string, count?: string) =>
      count === '1' ? `Fail ${files} on vale laiendiga` : `Failid ${files} on vale laiendiga`,
    en: (files: string, count?: string) =>
      count === '1' ? `File ${files} has the wrong extension` : `Files ${files} have the wrong extension`,
    ru: (files: string, count?: string) =>
      count === '1' ? `Файл ${files} имеет неправильное расширение` : `Файлы ${files} имеют неправильное расширение`,
  },
  'file-upload.failed': {
    description: 'Appended, for assistive technology only, to the name of a file marked invalid',
    components: ['FileUpload'],
    et: 'Sobimatu fail',
    en: 'Invalid file',
    ru: 'Недопустимый файл',
  },

  'file-upload.added': {
    description: 'How many files were added successfully',
    components: ['FileUpload', 'FileDropzone'],
    et: (count: string) => (count === '1' ? 'Lisatud 1 fail' : `Lisatud ${count} faili`),
    en: (count: string) => (count === '1' ? '1 file added' : `${count} files added`),
    ru: (count: string) => `Добавлено файлов: ${count}`,
  },

  'file-upload.duplicates-skipped': {
    description: 'Announced when files already in the list are skipped on a repeat selection',
    components: ['FileUpload', 'FileDropzone'],
    et: (files: string, count?: string) =>
      count === '1' ? `Fail ${files} on juba lisatud` : `Failid ${files} on juba lisatud`,
    en: (files: string, count?: string) =>
      count === '1' ? `File ${files} has already been added` : `Files ${files} have already been added`,
    ru: (files: string, count?: string) =>
      count === '1' ? `Файл ${files} уже добавлен` : `Файлы ${files} уже добавлены`,
  },

  'file-upload.failed-some': {
    description: 'Error label for rejected files (wrong extension)',
    components: ['FileUpload'],
    et: (files: string) => `Fail(id) ${files} on vale laiendiga`,
    en: (files: string) => `File(s) ${files} have the wrong extension`,
    ru: (files: string) => `Файл(ы) ${files} имеют неправильное расширение`,
  },

  'file-upload.removed': {
    description: 'Announced to screen readers when a file is removed',
    components: ['FileUpload'],
    et: (file: string) => `Fail ${file} eemaldatud`,
    en: (file: string) => `File ${file} removed`,
    ru: (file: string) => `Файл ${file} удалён`,
  },
  'file-upload.uploaded': {
    description: 'Announced to screen readers when the upload of a listed file finishes',
    components: ['FileUpload', 'FileDropzone'],
    et: (files: string, count?: string) =>
      count === '1' ? `Fail ${files} üles laaditud` : `Failid ${files} üles laaditud`,
    en: (files: string, count?: string) => (count === '1' ? `File ${files} uploaded` : `Files ${files} uploaded`),
    ru: (files: string, count?: string) => (count === '1' ? `Файл ${files} загружен` : `Файлы ${files} загружены`),
  },
  'file-upload.upload-failed': {
    description: 'Announced to screen readers when a listed file turns invalid, e.g. after a failed upload',
    components: ['FileUpload', 'FileDropzone'],
    et: (file: string) => `Faili ${file} üleslaadimine ebaõnnestus`,
    en: (file: string) => `File ${file} failed to upload`,
    ru: (file: string) => `Не удалось загрузить файл ${file}`,
  },

  'file-upload.remove-all': {
    description: 'Accessible name of the clear button, which sits next to the remove button of each file',
    components: ['FileUpload'],
    et: 'Eemalda kõik failid',
    en: 'Remove all files',
    ru: 'Удалить все файлы',
  },

  'file-upload.cleared': {
    description: 'Announced to screen readers when all files are removed',
    components: ['FileUpload'],
    et: 'Kõik failid eemaldatud',
    en: 'All files removed',
    ru: 'Все файлы удалены',
  },

  'file-dropzone.required': {
    description: 'Appended to the accessible name of the dropzone when the field is required',
    components: ['FileDropzone'],
    et: 'Kohustuslik väli',
    en: 'Required field',
    ru: 'Обязательное поле',
  },
  'file-dropzone.instructions': {
    description: 'Default sentence inside the dropzone telling the user what to do',
    components: ['FileDropzone'],
    et: 'Lohista failid siia või klõpsa failide valimiseks',
    en: 'Drop files here, or click to browse',
    ru: 'Перетащите файлы сюда или нажмите, чтобы выбрать',
  },
  'file-dropzone.failed': {
    description: 'Screen-reader status announced next to an invalid file in FileDropzone',
    components: ['FileDropzone'],
    et: 'Sobimatu fail',
    en: 'Invalid file',
    ru: 'Недопустимый файл',
  },
  'file-dropzone.file-rejected-extension': {
    description: 'Validation message shown under a single file that has a disallowed type',
    components: ['FileDropzone'],
    et: 'Failiformaat ei ole lubatud',
    en: 'File format is not allowed',
    ru: 'Формат файла не разрешён',
  },
  'file-dropzone.file-rejected-size': {
    description: 'Validation message shown under a single file that is too large',
    components: ['FileDropzone'],
    et: 'Fail on liiga suur',
    en: 'File is too large',
    ru: 'Файл слишком велик',
  },
  'file-dropzone.single-file-kept': {
    description: 'Announced when a selection brings more files than a single-file dropzone holds',
    components: ['FileDropzone'],
    et: (file: string) => `Lisada saab ainult ühe faili, lisatud ${file}`,
    en: (file: string) => `Only one file can be added, added ${file}`,
    ru: (file: string) => `Можно добавить только один файл, добавлен ${file}`,
  },
  'file-dropzone.no-file': {
    description: 'No file selected label for FileUpload or FileDropzone',
    components: ['FileDropzone', 'FileUpload'],
    et: 'Ühtegi faili pole valitud',
    en: 'No file has been chosen',
    ru: 'Файлы не выбраны',
  },
  'file-dropzone.selected-files': {
    description: 'Selected files label for FileUpload or FileDropzone',
    components: ['FileDropzone', 'FileUpload'],
    et: 'Valitud failid',
    en: 'Selected files',
    ru: 'Выбранные файлы',
  },
  'file-dropzone.files-selected': {
    description: 'Label for selected file count',
    components: ['FileDropzone', 'FileUpload'],
    et: (files: number) => (files === 1 ? `${files} fail valitud` : `${files} faili valitud`),
    en: (files: number) => (files === 1 ? `${files} file selected` : `${files} files selected`),
    ru: (files: number) =>
      pluralizeRu(files, {
        one: `${files} выбранный файл`,
        few: `${files} выбранных файла`,
        many: `${files} выбранных файлов`,
      }),
  },
  'modal.close': {
    description: 'Label for modals close button',
    components: ['Modal'],
    et: 'Sulge modaal',
    en: 'Close modal',
    ru: 'Закрыть модальное окно',
  },
  'sheet.close': {
    description: 'Label for the Sheet close button',
    components: ['Sheet'],
    et: 'Sulge',
    en: 'Close',
    ru: 'Закрыть',
  },
  'sheet.collapse': {
    description: 'Label for the Sheet collapse toggle when the sheet is expanded',
    components: ['Sheet'],
    et: 'Ahenda',
    en: 'Collapse',
    ru: 'Свернуть',
  },
  'sheet.expand': {
    description: 'Label for the Sheet collapse toggle when the sheet is collapsed',
    components: ['Sheet'],
    et: 'Laienda',
    en: 'Expand',
    ru: 'Развернуть',
  },
  'sheet.previous': {
    description: 'Label for the previous sheet button',
    components: ['Sheet'],
    et: 'Eelmine paneel',
    en: 'Previous sheet',
    ru: 'Предыдущая панель',
  },
  'sheet.next': {
    description: 'Label for the next sheet button',
    components: ['Sheet'],
    et: 'Järgmine paneel',
    en: 'Next sheet',
    ru: 'Следующая панель',
  },
  'sheet.position': {
    description: 'Current position in the group of open sheets',
    components: ['Sheet'],
    et: (current: number, total: number) => `Paneel ${current} / ${total}`,
    en: (current: number, total: number) => `Sheet ${current} of ${total}`,
    ru: (current: number, total: number) => `Панель ${current} из ${total}`,
  },
  'dateField.disabledDateError': {
    description:
      'Inline error shown when the user types a date that fails the disable matchers (`disablePast`, `disableFuture`, `minDate`, `maxDate`, `disabledMatchers`).',
    components: ['DateField', 'DateTimeField'],
    et: 'Valitud kuupäev pole saadaval',
    en: 'Selected date is not available',
    ru: 'Выбранная дата недоступна',
  },
  'dateField.invalidDateError': {
    description:
      'Inline error shown when the user types text that cannot be parsed into a valid date for the current mode.',
    components: ['DateField', 'DateTimeField'],
    et: 'Vigane kuupäev',
    en: 'Invalid date',
    ru: 'Неверная дата',
  },
  'dateField.openCalendar': {
    description: 'Accessible name for the calendar toggle button in the DateField input.',
    components: ['DateField', 'DateTimeField'],
    et: 'Ava kalender',
    en: 'Open calendar',
    ru: 'Открыть календарь',
  },
  'calendar.rangeStart': {
    description: 'Added to the name of the first day of a selected range',
    components: ['Calendar', 'DateField', 'DateTimeField'],
    et: 'vahemiku algus',
    en: 'range start',
    ru: 'начало периода',
  },
  'calendar.rangeMiddle': {
    description: 'Added to the name of a day between the first and last day of a selected range',
    components: ['Calendar', 'DateField', 'DateTimeField'],
    et: 'vahemikus',
    en: 'in range',
    ru: 'в периоде',
  },
  'calendar.rangeEnd': {
    description: 'Added to the name of the last day of a selected range',
    components: ['Calendar', 'DateField', 'DateTimeField'],
    et: 'vahemiku lõpp',
    en: 'range end',
    ru: 'конец периода',
  },
  'calendar.selectRangeEnd': {
    description: 'Announced to screen readers after the first day of a range is selected',
    components: ['Calendar', 'DateField', 'DateTimeField'],
    et: 'Vali lõppkuupäev',
    en: 'Select the end date',
    ru: 'Выберите дату окончания',
  },
  'calendar.selectedRange': {
    description: 'Announced to screen readers after the last day of a range is selected',
    components: ['Calendar', 'DateField', 'DateTimeField'],
    et: (from: string, to: string) => `Valitud vahemik: ${from} – ${to}`,
    en: (from: string, to: string) => `Selected range: ${from} – ${to}`,
    ru: (from: string, to: string) => `Выбранный период: ${from} – ${to}`,
  },
  'calendar.deselected': {
    description: 'Announced to screen readers, after the date, when a selected day is deselected',
    components: ['Calendar', 'DateField', 'DateTimeField'],
    et: 'valik eemaldatud',
    en: 'selection removed',
    ru: 'выбор снят',
  },
  'calendar.availableDay': {
    description: 'Added to the name of a day marked with `availableDays`',
    components: ['Calendar', 'DateField'],
    et: 'saadaval',
    en: 'available',
    ru: 'доступно',
  },
  'calendar.selected': {
    description: 'Announced to screen readers, after the month or year, when a month or year is selected as the value',
    components: ['Calendar', 'DateField'],
    et: 'valitud',
    en: 'selected',
    ru: 'выбрано',
  },
  'dateTimeField.timeHeading': {
    description: 'Heading rendered above the time picker in DateTimeField',
    components: ['DateTimeField'],
    et: 'Kellaaeg',
    en: 'Time',
    ru: 'Время',
  },
  'dateTimeField.selectTime': {
    description: 'Footer link in the multi-step DateTimeField calendar that advances to the time picker',
    components: ['DateTimeField'],
    et: 'Vali kellaaeg',
    en: 'Select time',
    ru: 'Выбрать время',
  },
  'dateTimeField.back': {
    description: 'Back link in the multi-step DateTimeField time picker that returns to the calendar',
    components: ['DateTimeField'],
    et: 'Tagasi',
    en: 'Back',
    ru: 'Назад',
  },
  'select.loading': {
    description: 'Text when select options are loading',
    components: ['select'],
    et: 'Laadimine...',
    en: 'Loading...',
    ru: 'Загрузка...',
  },
  'select.no-options': {
    description: 'Text when select has no options',
    components: ['select'],
    et: 'Valikud puuduvad',
    en: 'No options',
    ru: 'Нет вариантов',
  },
  'inline-edit.edit': {
    description: 'Screen-reader prefix on the InlineEdit read trigger, e.g. "Edit {label}".',
    components: ['InlineEdit'],
    et: 'Muuda',
    en: 'Edit',
    ru: 'Изменить',
  },
  'search.loading': {
    description: 'Loading row shown in the Search suggestions listbox while suggestions are being fetched',
    components: ['Search'],
    et: 'Otsin...',
    en: 'Searching...',
    ru: 'Поиск...',
  },
  'search.no-results': {
    description: 'Text shown in the Search suggestions listbox when no suggestions match the query',
    components: ['Search'],
    et: 'Tulemusi ei leitud',
    en: 'No results found',
    ru: 'Результаты не найдены',
  },
  'search.results-count': {
    description: 'Politely announced live-region text stating how many Search suggestions are available',
    components: ['Search'],
    et: (count: number) => `${count} ${count === 1 ? 'vaste' : 'vastet'}`,
    en: (count: number) => `${count} ${count === 1 ? 'result' : 'results'}`,
    ru: (count: number) => `Совпадений: ${count}`,
  },
  'table.no-data': {
    description: 'Default placeholder shown in the Table body when `data` is empty.',
    components: ['Table'],
    et: 'Andmed puuduvad',
    en: 'No data',
    ru: 'Нет данных',
  },
  'table-card.select-row': {
    description: 'Accessible label for the TableCard selection checkbox.',
    components: ['TableCard'],
    et: 'Vali rida',
    en: 'Select row',
    ru: 'Выбрать строку',
  },
  'table.filter-placeholder': {
    description: 'Placeholder for the per-column filter inputs rendered under the header.',
    components: ['Table'],
    et: 'Filtreeri…',
    en: 'Filter…',
    ru: 'Фильтр…',
  },
  'table.filter-input': {
    description: 'Accessible label for the per-column filter input. Receives the column label.',
    components: ['Table'],
    et: (columnLabel?: string) => `Filtreeri veergu ${columnLabel ?? ''}`.trim(),
    en: (columnLabel?: string) => `Filter ${columnLabel ?? 'column'}`.trim(),
    ru: (columnLabel?: string) => `Фильтр ${columnLabel ?? ''}`.trim(),
  },
  'table.filter-applied': {
    description: 'Appended to the column filter button name while a filter is applied to the column.',
    components: ['Table'],
    et: 'rakendatud',
    en: 'applied',
    ru: 'применён',
  },
  'table.filter-apply': {
    description: 'Apply action in the footer of the column filter popover.',
    components: ['Table'],
    et: 'Filtreeri',
    en: 'Apply',
    ru: 'Применить',
  },
  'table.filter-clear': {
    description: 'Clear action in the footer of the column filter popover: removes the applied filter.',
    components: ['Table'],
    et: 'Tühjenda',
    en: 'Clear',
    ru: 'Сбросить',
  },
  'table.filter-cancel': {
    description:
      'Cancel action in the footer of the column filter popover: closes it without changing the applied filter.',
    components: ['Table'],
    et: 'Tühista',
    en: 'Cancel',
    ru: 'Отмена',
  },
  'table.row-details': {
    description: 'Accessible label of the expand toggle in expandable rows.',
    components: ['Table'],
    et: 'Rea üksikasjad',
    en: 'Row details',
    ru: 'Сведения о строке',
  },
  'table.drag-row': {
    description: 'Accessible label for the drag-handle button when `reorderableRows` is on.',
    components: ['Table'],
    et: 'Lohista rida',
    en: 'Drag row',
    ru: 'Перетащить строку',
  },
  'table.drag-column': {
    description: 'Accessible label for the column drag-handle button when `reorderableColumns` is on.',
    components: ['Table'],
    et: (columnLabel: string) => `Lohista veergu ${columnLabel}`,
    en: (columnLabel: string) => `Drag column ${columnLabel}`,
    ru: (columnLabel: string) => `Перетащить столбец ${columnLabel}`,
  },
  'table.reorder-column': {
    description: 'Accessible header label for the built-in row-reorder (drag-handle) column.',
    components: ['Table'],
    et: 'Järjesta',
    en: 'Reorder',
    ru: 'Порядок',
  },
  'table.select-column': {
    description: 'Accessible header label for the built-in selection column.',
    components: ['Table'],
    et: 'Vali',
    en: 'Select',
    ru: 'Выбрать',
  },
  'table.expand-column': {
    description: 'Accessible header label for the built-in row-expansion column.',
    components: ['Table'],
    et: 'Laienda',
    en: 'Expand',
    ru: 'Развернуть',
  },
  'table.reorder.pickup': {
    description: 'Live-region message when a column is picked up for keyboard reordering.',
    components: ['Table'],
    et: (columnLabel: string) => `${columnLabel} valitud.`,
    en: (columnLabel: string) => `${columnLabel} picked up.`,
    ru: (columnLabel: string) => `${columnLabel} взят.`,
  },
  'table.reorder.instructions': {
    description: 'Description of the column reorder drag handle.',
    components: ['Table'],
    et: 'Tühik või Enter valib ja paigutab, vasak- ja paremnool liigutavad, Escape tühistab.',
    en: 'Space or Enter picks up and drops, Left and Right arrows move, Escape cancels.',
    ru: 'Пробел или Enter берёт и ставит, стрелки влево и вправо перемещают, Escape отменяет.',
  },
  'table.reorder.move': {
    description: 'Live-region message while a picked-up column is moved between positions.',
    components: ['Table'],
    et: (columnLabel: string, position: number) => `Veerg ${columnLabel} positsioonil ${position}.`,
    en: (columnLabel: string, position: number) => `Column ${columnLabel} at position ${position}.`,
    ru: (columnLabel: string, position: number) => `Столбец ${columnLabel} на позиции ${position}.`,
  },
  'table.reorder.drop': {
    description: 'Live-region message when a column is dropped at its new position.',
    components: ['Table'],
    et: (columnLabel: string, position: number) => `Veerg ${columnLabel} paigutatud positsioonile ${position}.`,
    en: (columnLabel: string, position: number) => `Column ${columnLabel} moved to position ${position}.`,
    ru: (columnLabel: string, position: number) => `Столбец ${columnLabel} перемещён на позицию ${position}.`,
  },
  'table.reorder.cancel': {
    description: 'Live-region message when column reordering is cancelled.',
    components: ['Table'],
    et: 'Veeru ümberjärjestamine tühistatud.',
    en: 'Column reordering cancelled.',
    ru: 'Перестановка столбцов отменена.',
  },
  'table.row-reorder.pickup': {
    description: 'Live-region message when a row is picked up for keyboard reordering.',
    components: ['Table'],
    et: (position: number) => `Rida ${position} valitud.`,
    en: (position: number) => `Row ${position} picked up.`,
    ru: (position: number) => `Строка ${position} взята.`,
  },
  'table.row-reorder.instructions': {
    description: 'Description of the row reorder drag handle.',
    components: ['Table'],
    et: 'Tühik või Enter valib ja paigutab, üles- ja allanool liigutavad, Escape tühistab.',
    en: 'Space or Enter picks up and drops, Up and Down arrows move, Escape cancels.',
    ru: 'Пробел или Enter берёт и ставит, стрелки вверх и вниз перемещают, Escape отменяет.',
  },
  'table.row-reorder.move': {
    description: 'Live-region message while a picked-up row is moved between positions.',
    components: ['Table'],
    et: (position: number) => `Rida liigutatud positsioonile ${position}.`,
    en: (position: number) => `Row moved to position ${position}.`,
    ru: (position: number) => `Строка перемещена на позицию ${position}.`,
  },
  'table.row-reorder.drop': {
    description: 'Live-region message when a row is dropped at its new position.',
    components: ['Table'],
    et: (position: number) => `Rida paigutatud positsioonile ${position}.`,
    en: (position: number) => `Row dropped at position ${position}.`,
    ru: (position: number) => `Строка размещена на позиции ${position}.`,
  },
  'table.row-reorder.cancel': {
    description: 'Live-region message when row reordering is cancelled.',
    components: ['Table'],
    et: 'Ridade ümberjärjestamine tühistatud.',
    en: 'Row reordering cancelled.',
    ru: 'Перестановка строк отменена.',
  },
  'table.columns': {
    description: 'Default label on the `Table.ColumnsMenu` trigger (column-visibility menu).',
    components: ['TableColumnsMenu'],
    et: 'Kohanda',
    en: 'Customize',
    ru: 'Настроить',
  },
  'select.select-all': {
    description: 'Label for the "Select all" toggle inside multi-select dropdown',
    components: ['select'],
    et: 'Vali kõik',
    en: 'Select all',
    ru: 'Выбрать все',
  },
  'stepper.completed': {
    description: 'Label for screen-reader that this step is completed (visually hidden)',
    components: ['StepperNav'],
    et: 'Lõpetatud',
    en: 'Completed',
    ru: 'Завершено',
  },
  'stepper.not-completed': {
    description: 'Label for screen-reader that this step is not completed (visually hidden)',
    components: ['StepperNav'],
    et: 'Lõpetamata',
    en: 'Not completed',
    ru: 'Не завершено',
  },
  'stepper.error': {
    description: 'Label for screen-reader that this step has errors (visually hidden)',
    components: ['StepperNav', 'VerticalStepper'],
    et: 'Vigane',
    en: 'Has errors',
    ru: 'Содержит ошибки',
  },
  'stepper.disabled': {
    description: 'Label for screen-reader that this step is disabled / not available (visually hidden)',
    components: ['VerticalStepper'],
    et: 'Pole saadaval',
    en: 'Not available',
    ru: 'Недоступно',
  },
  'stepper.previous': {
    description: 'Accessible label for the CardStepper previous-step button',
    components: ['CardStepper'],
    et: 'Eelmine samm',
    en: 'Previous step',
    ru: 'Предыдущий шаг',
  },
  'stepper.next': {
    description: 'Accessible label for the CardStepper next-step button',
    components: ['CardStepper'],
    et: 'Järgmine samm',
    en: 'Next step',
    ru: 'Следующий шаг',
  },
  'stepper.open-steps': {
    description: 'Accessible label for the CardStepper button that opens the step list',
    components: ['CardStepper'],
    et: 'Ava sammud',
    en: 'Open steps',
    ru: 'Открыть шаги',
  },
  'stepper.steps': {
    description: 'Heading of the CardStepper step-list modal',
    components: ['CardStepper'],
    et: 'Sammud',
    en: 'Steps',
    ru: 'Шаги',
  },
  'stepper.status': {
    description: 'Screen-reader phrasing for the CardStepper "N / M" step counter',
    components: ['CardStepper'],
    et: (current: number, total: number) => `Samm ${current} / ${total}`,
    en: (current: number, total: number) => `Step ${current} of ${total}`,
    ru: (current: number, total: number) => `Шаг ${current} из ${total}`,
  },
  'skeleton.loading': {
    description: 'Announced by screen-readers when skeleton is loading',
    components: ['Skeleton'],
    et: 'Laadimine',
    en: 'Loading',
    ru: 'Загрузка',
  },
  'skeleton.loading-completed': {
    description: 'Announced by screen-readers when skeleton has completed loading',
    components: ['Skeleton'],
    et: 'Laadimine lõpetatud',
    en: 'Loading completed',
    ru: 'Загрузка завершена',
  },
  'spinner.loading': {
    description: 'Announced by screen-readers when spinner is loading',
    components: ['Spinner'],
    et: 'Laadimine',
    en: 'Loading',
    ru: 'Загрузка',
  },
  'button.loading': {
    description:
      'Announced by screen-readers when a button (or link) is in its loading state. The visible spinner is decorative, so this text is what conveys the loading state to assistive tech.',
    components: ['Button', 'Link'],
    et: 'Laadimine',
    en: 'Loading',
    ru: 'Загрузка',
  },
  'table.loading': {
    description: 'Shown when table is loading',
    components: ['Table'],
    et: 'Tabel laeb',
    en: 'Table is loading',
    ru: 'Таблица загружается',
  },
  'table.empty': {
    description: 'Shown when table is empty',
    components: ['Table'],
    et: 'Tulemused puuduvad',
    en: 'No results',
    ru: 'Нет результатов',
  },
  'table.error': {
    description: 'Shown when table is in error state',
    components: ['Table'],
    et: 'Tabeli andmete pärimisel tekkis viga',
    en: 'An error occurred while retrieving table data',
    ru: 'Произошла ошибка при получении данных таблицы',
  },
  'table.filter': {
    description:
      'Label for a filter toggle / trigger. Optionally receives the column label so screen readers announce which column is filtered (e.g. "Filter Name"); called with no argument it returns the bare "Filter".',
    components: ['Table', 'TableFilter'],
    et: (columnLabel?: string) => `Filtreeri${columnLabel ? ` veergu ${columnLabel}` : ''}`,
    en: (columnLabel?: string) => `Filter${columnLabel ? ` ${columnLabel}` : ''}`,
    ru: (columnLabel?: string) => `Фильтровать${columnLabel ? ` ${columnLabel}` : ''}`,
  },
  'table.filter.select-all': {
    description: 'Label for selecting all',
    components: ['Table', 'TableFilter'],
    et: 'Vali kõik',
    en: 'Select all',
    ru: 'Выбрать все',
  },
  'table.filter.remove-all': {
    description: 'Label for removing all',
    components: ['Table', 'TableFilter'],
    et: 'Eemalda kõik',
    en: 'Remove all',
    ru: 'Удалить все',
  },
  'checkbox-group.select-all': {
    description: 'Label for the CheckboxGroup select-all checkbox when not all options are selected',
    components: ['Checkbox'],
    et: 'Vali kõik',
    en: 'Select all',
    ru: 'Выбрать все',
  },
  'checkbox-group.remove-all': {
    description: 'Label for the CheckboxGroup select-all checkbox when every option is selected',
    components: ['Checkbox'],
    et: 'Eemalda kõik',
    en: 'Remove all',
    ru: 'Удалить все',
  },
  'table.filter.no-options': {
    description: 'When select filter has no options',
    components: ['Table', 'TableFilter'],
    et: 'Valikud puuduvad',
    en: 'No options',
    ru: 'Нет вариантов',
  },
  'table.filter.validation.no-spaces': {
    description: 'Filter validation error - Text can not start with spaces',
    components: ['Table', 'TableFilter'],
    et: 'Tekst ei tohi alata tühikutega',
    en: 'Filter text cant start with spaces',
    ru: 'Текст фильтра не может начинаться с пробелов',
  },
  'table.filter.validation.min-length': {
    description: 'Filter validation error - Text is too short',
    components: ['Table', 'TableFilter'],
    et: (count: number) => (count === 1 ? `Sisesta vähemalt ${count} tähemärk` : `Sisesta vähemalt ${count} tähemärki`),
    en: (count: number) => (count === 1 ? `Min length is ${count} char` : `Min length is ${count} chars`),
    ru: (count: number) => (count === 1 ? `Минимальная длина ${count} знак` : `Минимальная длина ${count} знаков`),
  },
  'table.filter.validation.to-before-from': {
    description: 'Filter validation error - End date is before start date',
    components: ['Table', 'TableFilter'],
    et: 'Lõppkuupäev on enne alguskuupäeva',
    en: 'End date must be after start date',
    ru: 'Дата окончания предшествует дате начала',
  },
  'table.filter.from': {
    description: 'Label for date filter from',
    components: ['Table', 'TableFilter'],
    et: 'Kuupäev alates',
    en: 'Date from',
    ru: 'Дата с',
  },
  'table.filter.to': {
    description: 'Label for date filter until',
    components: ['Table', 'TableFilter'],
    et: 'Kuupäev kuni',
    en: 'Date until',
    ru: 'Дата до',
  },
  'table.toggle-sub-row': {
    description: 'Toggle sub row button (Visually hidden)',
    components: ['Table'],
    et: (isExpaned: boolean) => (isExpaned ? 'Sulge alamrida' : 'Ava alamrida'),
    en: (isExpaned: boolean) => (isExpaned ? 'Close subrow' : 'Open subrow'),
    ru: (isExpaned: boolean) => (isExpaned ? 'Закрыть подстроку' : 'Открыть подстроку'),
  },
  'table.select-all': {
    description: 'Row selection - Label for check in table header',
    components: ['Table'],
    et: 'Vali kõik read',
    en: 'Select all rows',
    ru: 'Выбрать все строки',
  },
  'table.select-row': {
    description: 'Row selection - Label for check in table row',
    components: ['Table'],
    et: 'Vali rida',
    en: 'Select row',
    ru: 'Выбрать строку',
  },
  'table.sort': {
    description:
      'Accessible label for a column sort button. Receives the current sort direction and, optionally, the column label so screen readers announce which column is sorted.',
    components: ['Table'],
    et: (direction: 'asc' | 'desc' | false, columnLabel?: string) => {
      const col = columnLabel ? ` veergu ${columnLabel}` : '';
      return direction === 'asc'
        ? `Sorteeri${col} kahanevalt`
        : direction === 'desc'
        ? `Eemalda${col} sorteerimine`
        : `Sorteeri${col} kasvavalt`;
    },
    en: (direction: 'asc' | 'desc' | false, columnLabel?: string) => {
      const by = columnLabel ? ` by ${columnLabel}` : '';
      return direction === 'asc'
        ? `Sort${by} descending`
        : direction === 'desc'
        ? `Remove sorting${by}`
        : `Sort${by} ascending`;
    },
    ru: (direction: 'asc' | 'desc' | false, columnLabel?: string) => {
      const col = columnLabel ? ` по столбцу ${columnLabel}` : '';
      return direction === 'asc'
        ? `Сортировать${col} по убыванию`
        : direction === 'desc'
        ? `Отменить сортировку${col}`
        : `Сортировать${col} по возрастанию`;
    },
  },
  'tooltip.icon-trigger': {
    description: 'Label we use for icons that are tooltip triggers',
    components: ['TooltipTrigger'],
    et: 'Kuva tööriistavihje',
    en: 'Show tooltip',
    ru: 'Показать подсказку',
  },
  'toast.region': {
    description: 'Accessible name of the toast notifications region',
    components: ['ToastContainer'],
    et: 'Teavitused',
    en: 'Notifications',
    ru: 'Уведомления',
  },
  'pagination.title': {
    description: 'Label of the pagination',
    components: ['Table', 'Pagination'],
    et: 'Lehed',
    en: 'Pages',
    ru: 'Страницы',
  },
  'pagination.select-page': {
    description: 'Heading of the mobile page picker',
    components: ['Pagination'],
    et: 'Vali leht',
    en: 'Select page',
    ru: 'Выберите страницу',
  },
  'pagination.page': {
    description: 'Label of individual page numbers. The current page is conveyed by `aria-current`, not by the label.',
    components: ['Table', 'Pagination'],
    et: (page: number) => `Leht ${page}`,
    en: (page: number) => `Page ${page}`,
    ru: (page: number) => `Страница ${page}`,
  },
  'pagination.prev-page': {
    description: 'Previous page button label',
    components: ['Table', 'Pagination'],
    et: 'Eelmine leht',
    en: 'Previous page',
    ru: 'Предыдущая страница',
  },
  'pagination.next-page': {
    description: 'Next page button label',
    components: ['Table', 'Pagination'],
    et: 'Järgmine leht',
    en: 'Next page',
    ru: 'Следущая страница',
  },
  'pagination.results': {
    description:
      'Total results text. Returns the full localised string with count embedded — locales decide their own word order.',
    components: ['Table', 'Pagination'],
    et: (count?: number) => `${count ?? 0} ${count === 1 ? 'tulemus' : 'tulemust'}`,
    en: (count?: number) => `${count ?? 0} ${count === 1 ? 'result' : 'results'}`,
    ru: (count?: number) => `Результатов: ${count ?? 0}`,
  },
  'pagination.page-size': {
    description: 'Label of page size select',
    components: ['Table', 'Pagination'],
    et: 'Kuva korraga',
    en: 'Show per page',
    ru: 'Показывать по',
  },
  'pagination.page-status': {
    description:
      'Status message announced to screen readers via an aria-live region when the page changes. Receives the current page number and total page count.',
    components: ['Pagination'],
    et: (page?: number, total?: number) => `Leht ${page ?? 0} / ${total ?? 0}`,
    en: (page?: number, total?: number) => `Page ${page ?? 0} of ${total ?? 0}`,
    ru: (page?: number, total?: number) => `Страница ${page ?? 0} из ${total ?? 0}`,
  },
  'table-of-contents.title': {
    description: 'Title of the table of contents',
    components: ['TableOfContents'],
    et: 'Sisukord',
    en: 'Table of contents',
    ru: 'Содержание',
  },
  'table-of-contents.valid': {
    description: 'Number of valid steps',
    components: ['TableOfContents'],
    et: (count: string | number) => `${count} valiidsed`,
    en: (count: string | number) => `${count} valid`,
    ru: (count: string | number) => `${count} действительны`,
  },
  'table-of-contents.invalid': {
    description: 'Number of invalid steps',
    components: ['TableOfContents'],
    et: (count: string | number) => `${count} mitte valiidne`,
    en: (count: string | number) => `${count} invalid`,
    ru: (count: string | number) => `${count} неверный`,
  },
  'truncate.see-more': {
    description: 'See more button label',
    components: ['Truncate'],
    et: 'Näita rohkem',
    en: 'Show more',
    ru: 'Показать больше',
  },
  'truncate.see-less': {
    description: 'See less button label',
    components: ['Truncate'],
    et: 'Näita vähem',
    en: 'Show less',
    ru: 'Скрыть',
  },
  'vertical-progress.edit': {
    description: 'Edit button label',
    components: ['VerticalProgressItem'],
    et: 'Muuda',
    en: 'Edit',
    ru: 'редактировать',
  },
  'pickers.previousMonth': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers', 'DateField'],
    et: 'Eelmine kuu',
    en: 'Previous month',
    ru: 'Прошлый месяц',
  },
  'pickers.nextMonth': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers', 'DateField'],
    et: 'Järgmine kuu',
    en: 'Next month',
    ru: 'Следующий месяц',
  },
  'pickers.previousYear': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers', 'DateField'],
    et: 'Eelmine aasta',
    en: 'Previous year',
    ru: 'Предыдущий год',
  },
  'pickers.nextYear': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers', 'DateField'],
    et: 'Järgmine aasta',
    en: 'Next year',
    ru: 'Следующий год',
  },
  'pickers.yearSelection': {
    components: ['DateField'],
    et: 'Aasta valimine',
    en: 'Year selection',
    ru: 'Выбор года',
  },
  'pickers.monthSelection': {
    components: ['DateField'],
    et: 'Kuu valimine',
    en: 'Month selection',
    ru: 'Выбор месяца',
  },
  'pickers.openPreviousView': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Ava eelmine vaade',
    en: 'Open previous view',
    ru: 'Открыть предыдущий вид',
  },
  'pickers.openNextView': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Ava järgmine vaade',
    en: 'Open next view',
    ru: 'Открыть следующий вид',
  },
  'pickers.cancelButtonLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Tühista',
    en: 'Cancel',
    ru: 'Отмена',
  },
  'pickers.clearButtonLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Tühjenda',
    en: 'Clear',
    ru: 'Очистить',
  },
  'pickers.okButtonLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Kinnita',
    en: 'Confirm',
    ru: 'Подтвердить',
  },
  'pickers.todayButtonLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Täna',
    en: 'Today',
    ru: ' Сегодня',
  },
  'pickers.start': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Algus',
    en: 'Start',
    ru: 'Начало',
  },
  'pickers.end': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Lõpp',
    en: 'End',
    ru: 'Конец',
  },
  'pickers.calendarViewSwitchingButtonAriaLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (currentView: CalendarPickerView) =>
      currentView === 'day'
        ? 'Kalendri vaade on lahti, lülitu aasta vaatesse'
        : currentView === 'month'
        ? 'Kuu vaade on lahti, lülitu aasta vaatesse'
        : 'Aasta vaade on lahti, lülitu kalendri vaatesse',
    en: (currentView: CalendarPickerView) =>
      currentView === 'day'
        ? 'Calendar view is open, switch to year view'
        : currentView === 'month'
        ? 'Month view is open, switch to year view'
        : 'Year view is open, switch to calendar view',
    ru: (currentView: CalendarPickerView) =>
      currentView === 'day'
        ? 'Открыт календарный вид, переключиться на годовой вид'
        : currentView === 'month'
        ? 'Открыт месячный вид, переключиться на месячный вид'
        : 'Открыт годовой вид, переключиться на календарный вид',
  },
  'pickers.inputModeToggleButtonAriaLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (isKeyboardInputOpen: boolean, viewType: 'calendar' | 'clock') =>
      isKeyboardInputOpen
        ? `Teksti välja vaade on lahti, mine ${viewType === 'calendar' ? 'kalendri' : 'kella'} vaatesse`
        : `${viewType === 'calendar' ? 'Kalendri' : 'Kella'} vaade on lahti, mine teksti välja vaatesse`,
    en: (isKeyboardInputOpen: boolean, viewType: 'calendar' | 'clock') =>
      isKeyboardInputOpen
        ? `Text input view is open, go to ${viewType === 'calendar' ? 'calendar' : 'clock'} view`
        : `${viewType === 'calendar' ? 'Calendar' : 'Clock'} view is open, go to text input view`,
    ru: (isKeyboardInputOpen: boolean, viewType: 'calendar' | 'clock') =>
      isKeyboardInputOpen
        ? `Вид ввода текста открыт, перейти к виду ${viewType === 'calendar' ? 'календаря' : 'времени'}`
        : `Вид ${viewType === 'calendar' ? 'календаря' : 'времени'} открыт, перейти к виду ввода текста`,
  },
  'pickers.clockLabelText': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (view: ClockPickerView, time: TimePickerValue, adapter: MuiPickersAdapter<TimePickerValue>) =>
      `Vali ${view === 'hours' ? 'tunnid' : view === 'minutes' ? 'minutid' : 'sekundid'}. ${
        time === null ? 'Aega pole valitud' : `Valitud aeg on ${adapter.format(time, 'fullTime')}`
      }`,
    en: (view: ClockPickerView, time: TimePickerValue, adapter: MuiPickersAdapter<TimePickerValue>) =>
      `Select ${view === 'hours' ? 'hours' : view === 'minutes' ? 'minutes' : 'seconds'}. ${
        time === null ? 'No time selected' : `Selected time is ${adapter.format(time, 'fullTime')}`
      }`,
    ru: (view: ClockPickerView, time: TimePickerValue, adapter: MuiPickersAdapter<TimePickerValue>) =>
      `Выбрать ${view === 'hours' ? 'часы' : view === 'minutes' ? 'минуты' : 'секунды'}. ${
        time === null ? 'Время не выбрано' : `Выбранное время ${adapter.format(time, 'fullTime')}`
      }`,
  },
  'pickers.hoursClockNumberText': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (hours: string) => `${hours} tundi`,
    en: (hours: string) => `${hours} hours`,
    ru: (hours: string) => `${hours} часов`,
  },
  'pickers.minutesClockNumberText': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (hours: string) => `${hours} minutit`,
    en: (hours: string) => `${hours} minutes`,
    ru: (hours: string) => `${hours} минут`,
  },
  'pickers.secondsClockNumberText': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (hours: string) => `${hours} sekundit`,
    en: (hours: string) => `${hours} seconds`,
    ru: (hours: string) => `${hours} секунд`,
  },
  'pickers.openDatePickerDialogue': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (date: DatepickerValue, utils: MuiPickersAdapter<DatepickerValue>) =>
      date !== null && utils.isValid(date)
        ? `Vali kuupäev, valitud kuupäev on ${utils.format(date, 'fullDate')}`
        : 'Vali kuupäev',
    en: (date: DatepickerValue, utils: MuiPickersAdapter<DatepickerValue>) =>
      date !== null && utils.isValid(date)
        ? `Choose date, selected date is ${utils.format(date, 'fullDate')}`
        : 'Choose date',
    ru: (date: DatepickerValue, utils: MuiPickersAdapter<DatepickerValue>) =>
      date !== null && utils.isValid(date)
        ? `Выберите дату, выбранная дата ${utils.format(date, 'fullDate')}`
        : 'Выберите дату',
  },
  'pickers.openTimePickerDialogue': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: (date: TimePickerValue, utils: MuiPickersAdapter<TimePickerValue>) =>
      date !== null && utils.isValid(date)
        ? `Vali kellaaeg, valitud kellaaeg on ${utils.format(date, 'fullTime')}`
        : 'Vali kellaaeg',
    en: (date: TimePickerValue, utils: MuiPickersAdapter<TimePickerValue>) =>
      date !== null && utils.isValid(date)
        ? `Choose time, selected time is ${utils.format(date, 'fullTime')}`
        : 'Choose time',
    ru: (date: TimePickerValue, utils: MuiPickersAdapter<TimePickerValue>) =>
      date !== null && utils.isValid(date)
        ? `Выберите время, выбранное время ${utils.format(date, 'fullTime')}`
        : 'Выберите время',
  },
  'pickers.timeTableLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Vali kellaaeg',
    en: 'Pick time',
    ru: 'Выберите время',
  },
  'pickers.dateTableLabel': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Vali kuupäev',
    en: 'Pick date',
    ru: 'Выберите дату',
  },
  'pickers.datePickerDefaultToolbarTitle': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Vali kuupäev',
    en: 'Pick date',
    ru: 'Выберите дату',
  },
  'pickers.dateTimePickerDefaultToolbarTitle': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Vali kuupäev ja kellaaeg',
    en: 'Pick date and time',
    ru: 'Выберите время и дату',
  },
  'pickers.timePickerDefaultToolbarTitle': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Vali kellaaeg',
    en: 'Pick time',
    ru: 'Выберите время',
  },
  'pickers.dateRangePickerDefaultToolbarTitle': {
    description: `Translation for ${muiTranslationsUrl}`,
    components: ['Pickers'],
    et: 'Vali kuupäeva vahemik',
    en: 'Pick date range',
    ru: 'Выберите даты',
  },
  'footer.title': {
    description: 'Label for screen-reader for footer navigation title',
    components: ['Footer'],
    et: 'Jalus',
    en: 'Footer',
    ru: 'Нижний колонтитул',
  },
  'numberField.decrement': {
    description: 'Label for screen-reader for number field decrease button',
    components: ['NumberField'],
    et: (_count: string | number, _field?: string) => 'Vähenda',
    en: (_count: string | number, _field?: string) => 'Decrease',
    ru: (_count: string | number, _field?: string) => 'Уменьшить',
  },
  'numberField.increment': {
    description: 'Label for screen-reader for number field increase button',
    components: ['NumberField'],
    et: (_count: string | number, _field?: string) => 'Suurenda',
    en: (_count: string | number, _field?: string) => 'Increase',
    ru: (_count: string | number, _field?: string) => 'Увеличить',
  },
  'numberField.quantityUpdated': {
    description: 'Label for screen-reader when quantity get updated by button click',
    components: ['NumberField'],
    et: (count: string | number, suffix?: string) => (suffix ? `${count} ${suffix}` : `${count}`),
    en: (count: string | number, suffix?: string) => (suffix ? `${count} ${suffix}` : `${count}`),
    ru: (count: string | number, suffix?: string) => (suffix ? `${count} ${suffix}` : `${count}`),
  },
  'sidenav.collapse': {
    description: 'Label for the desktop sidenav collapse/expand button',
    components: ['Sidenav'],
    et: (isCollapsed: boolean) => (isCollapsed ? 'Laienda menüü' : 'Ahenda menüü'),
    en: (isCollapsed: boolean) => (isCollapsed ? 'Expand menu' : 'Collapse menu'),
    ru: (isCollapsed: boolean) => (isCollapsed ? 'Развернуть меню' : 'Свернуть меню'),
  },
  'sidenav.back': {
    description: 'Visually hidden text before the parent name on the side navigation back-to-parent button',
    components: ['Sidenav'],
    et: 'Tagasi',
    en: 'Back',
    ru: 'Назад',
  },
  'sidenav.backToMainMenu': {
    description: 'Side navigation label',
    components: ['Sidenav'],
    et: 'Peamenüüsse',
    en: 'Back to main menu',
    ru: 'Назад в главное меню',
  },
  'sidenav.backtoMenu': {
    description: 'Deprecated, no longer used: pass `backToParentMenuLabel` to `SideNav` instead',
    components: ['Sidenav'],
    et: 'menüüsse',
    en: 'menu',
    ru: 'меню',
  },
  'sidenav.toggle': {
    description: 'Label of the button that opens and closes the mobile menu',
    components: ['Sidenav', 'TopNav'],
    et: 'Menüü',
    en: 'Menu',
    ru: 'Меню',
  },
  'sidenav.toggleSubmenuChildren': {
    description: 'Side navigation label for toggling submenu',
    components: ['Sidenav'],
    et: ({ children }: { children: React.ReactNode }) => `${children} alammenüü`,
    en: ({ children }: { children: React.ReactNode }) => `${children} submenu`,
    ru: ({ children }: { children: React.ReactNode }) => `Подменю ${children}`,
  },
  'sidenav.submenu': {
    description: 'Side navigation label for submenu',
    components: ['Sidenav'],
    et: 'Alammenüü',
    en: 'Submenu',
    ru: 'Подменю',
  },
  'infoButton.moreInformation': {
    description: 'More information button label',
    components: ['InfoButton'],
    et: 'Rohkem infot',
    en: 'More information',
    ru: 'Больше информации',
  },
  'timePicker.pickTime': {
    description: 'Internal label for time picker, not visible for users but announced by screen readers',
    components: ['TimePicker'],
    et: 'Vali kellaaeg',
    en: 'Pick time',
    ru: 'Выберите время',
  },
  'baseMapSelection.transparency': {
    description: 'Accessible name for the base map transparency slider and its numeric field',
    components: ['BaseMapSelection'],
    et: 'Nähtavus',
    en: 'Visibility',
    ru: 'Видимость',
  },
  'rating.raters': {
    description: 'Suffix in the read-only Rating summary showing how many people rated, e.g. "271 hindajat"',
    components: ['Rating'],
    et: (count: number) => `${count} ${count === 1 ? 'hindaja' : 'hindajat'}`,
    en: (count: number) => `${count} ${count === 1 ? 'rating' : 'ratings'}`,
    ru: (count: number) =>
      pluralizeRu(count, { one: `${count} оценка`, few: `${count} оценки`, many: `${count} оценок` }),
  },
});

type DefaultLabels = typeof labelsMap;
export interface TediLabels extends DefaultLabels {}
