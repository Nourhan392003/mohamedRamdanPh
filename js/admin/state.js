/* حالة لوحة التحكم المشتركة */
export const S = {
  siteData: null,
  mediaLib: { images: [], videos: [] },
  activeTab: "general",
  editingAlbumIdx: null,
  editingPackageIdx: null,
  editingPrintIdx: null,
  editingReelIdx: null,
  reelFilterQuery: "",
  dirty: false,
  mediaPickerCb: null,
  mediaPickerType: "image",
};
