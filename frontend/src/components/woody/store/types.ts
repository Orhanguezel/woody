import type { WoodyEducationDetails } from '@shared/shared-types/woody-product-education';

export type StoreProduct = {
  id: string;
  title: string;
  slug: string;
  description?: string;
  image?: string;
  videoUrl?: string;
  alt?: string;
  price: number;
  currency: string;
  categorySlug?: string;
  categoryName?: string;
  seriesSlug?: string;
  seriesName?: string;
  levelSlug?: string;
  levelName?: string;
  levelRank?: number | null;
  purchaseMode?: 'online' | 'quote';
  isFree?: boolean;
  accessDurationDays?: number | null;
  hasPhysical?: boolean;
  stock_quantity?: number;
  /** products.min_quantity — 1'den buyukse o adedin altinda siparis verilemez */
  minQuantity?: number;
  product_code?: string;
  meta_title?: string;
  meta_description?: string;
  contents?: StoreProductContent[];
  educationDetails?: WoodyEducationDetails;
};

export type StoreProductContent = {
  id: string;
  kind: 'digital' | 'physical';
  mediaType?: 'video' | 'pdf' | 'audio' | 'image' | 'other' | null;
  title: string;
  description?: string;
  isPreview: boolean;
  displayOrder: number;
};

export type StoreTaxonomyItem = {
  id: string;
  code?: string;
  slug: string;
  name: string;
  /** category_i18n.description — magaza bolum basligi altindaki aciklama satiri. */
  description?: string;
  order?: number;
  rank?: number;
};

export type StoreTaxonomy = {
  categories: StoreTaxonomyItem[];
  series: StoreTaxonomyItem[];
  levels: StoreTaxonomyItem[];
};

export type StoreProductFilters = {
  category?: string;
  series?: string;
  level?: string;
  isFree?: boolean;
};

export type StoreUiCopy = Partial<Record<
  | 'addToCart'
  | 'continueToCheckout'
  | 'checkoutStepsLabel'
  | 'locationUnavailable'
  | 'locating'
  | 'itemsCount'
  | 'clearCart'
  | 'youMayAlsoLike'
  | 'stepCart'
  | 'stepAccount'
  | 'stepAddress'
  | 'stepPayment'
  | 'securePayment'
  | 'acceptedCards'
  | 'addressBook'
  | 'addNewAddress'
  | 'editAddress'
  | 'deleteAddress'
  | 'deleteAddressConfirm'
  | 'saveAddress'
  | 'cancel'
  | 'addressTitleLabel'
  | 'titleHome'
  | 'titleWork'
  | 'titleSchool'
  | 'titleOther'
  | 'searchAddress'
  | 'searchAddressPlaceholder'
  | 'searchNoResults'
  | 'geoUnavailable'
  | 'useMyLocation'
  | 'locationDenied'
  | 'mapHint'
  | 'addressLine'
  | 'defaultShipping'
  | 'defaultBilling'
  | 'selectShippingAddress'
  | 'selectBillingAddress'
  | 'invoiceForAddress'
  | 'noAddressesYet'
  | 'errorAddressPhone'
  | 'errorAddressName'
  | 'errorAddressLimit'
  | 'manageAddresses'
  | 'edit'
  | 'cartAdded'
  | 'viewCart'
  | 'cartTitle'
  | 'continueShopping'
  | 'proceedToCheckout'
  | 'loginToCheckout'
  | 'checkoutLoginNote'
  | 'removeItem'
  | 'subtotal'
  | 'orderSummary'
  | 'contactInfo'
  | 'shippingAddress'
  | 'billingAddress'
  | 'billingSameAsShipping'
  | 'invoiceType'
  | 'invoiceIndividual'
  | 'invoiceCorporate'
  | 'identityNumber'
  | 'identityHint'
  | 'companyName'
  | 'taxOffice'
  | 'taxNumber'
  | 'saveAddresses'
  | 'errorShippingAddress'
  | 'errorBillingAddress'
  | 'errorBillingName'
  | 'errorBillingIdentity'
  | 'errorBillingCompany'
  | 'errorBillingTaxNumber'
  | 'errorLoginRequired'
  | 'cartUnavailableItems'
  | 'answerIntro'
  | 'ageCta'
  | 'address'
  | 'all'
  | 'back'
  | 'backToLibrary'
  | 'cart'
  | 'cartEmpty'
  | 'checkoutBusy'
  | 'checkoutFailed'
  | 'checkoutFailureDescription'
  | 'checkoutFailureTitle'
  | 'checkoutReturnToStore'
  | 'checkoutSuccessDescription'
  | 'checkoutSuccessTitle'
  | 'city'
  | 'classroomNote'
  | 'comingSoon'
  | 'content'
  | 'contents'
  | 'country'
  | 'digital'
  | 'district'
  | 'email'
  | 'free'
  | 'freeAddFailed'
  | 'freeAdding'
  | 'freeAdded'
  | 'freeWatch'
  | 'goToLibrary'
  | 'goToSeries'
  | 'goToStore'
  | 'heroSubtitle'
  | 'libraryDescription'
  | 'libraryEmpty'
  | 'libraryTitle'
  | 'loading'
  | 'locked'
  | 'login'
  | 'loginRequired'
  | 'name'
  | 'newTab'
  | 'notes'
  | 'open'
  | 'orderCreated'
  | 'orderReceivedIyzicoDisabled'
  | 'orderReceivedPaymentFailed'
  | 'payWithIyzico'
  | 'phone'
  | 'physical'
  | 'physicalShippingNote'
  | 'postalCode'
  | 'preview'
  | 'productDetail'
  | 'productVideo'
  | 'buyNow'
  | 'quantity'
  | 'minQuantityBadge'
  | 'minQuantityError'
  | 'minOrderNote1'
  | 'minOrderNote2'
  | 'minOrderNote3'
  | 'payWithPaytr'
  | 'quoteCta'
  | 'refresh'
  | 'remainingDays'
  | 'requestQuote'
  | 'shippingAddressRequired'
  | 'shippingFieldsRequired'
  | 'storeEyebrow'
  | 'teacherSetNote'
  | 'termsAccept'
  | 'termsContract'
  | 'termsInfo'
  | 'termsKvkk'
  | 'termsKvkkAccept'
  | 'total'
  | 'unlimited'
  | 'unlimitedAccess'
  | 'viewerAudio'
  | 'viewerPdf'
  | 'viewerVideo',
  string
>>;
