import { resolveSteamClassModule, resetSteamClassModuleCache } from './class-module-cache';

export type CssClasses = { [name: string]: string };

const LIBRARY_SIDEBAR_ENTRY_CLASSES_FALLBACK: CssClasses = {
	Container: '-RwMs73Mz64-',
	GameListEntryContainer: 'UKRxXJKPRQ4-',
	GameListEntryName: '_6ro9yCwxPkY-',
	GameIcon: 'GGW11AtKLLk-',
};
const LIBRARY_SIDEBAR_CLASSES_FALLBACK: CssClasses = {
	Container: 'jsz9DAW75D8-',
	GameListHomeAndSearch: 'OMX-rn-oGME-',
	CollectionsButton: 'YNaQwPd6Wdg-',
};

export const FEED_CLASSES_FALLBACK: CssClasses = {
	ActivityFeedContainer: 'zt9a8XZk-Pw-',
	FetchMoreContainer: 'Q-Dm9chvlNI-',
	ViewLastNews: 'mbkXtfckgi4-',
	AddToFeed: 'jRZeqtrOngw-',
	PostTextEntry: 'Mxxx6HdqW6Q-',
	StatusInputBox: 'kp9pqLJVa8M-',
	StatusInputTextArea: 'dxGTbbVwLp4-',
	StatusControlsRow: 'C4CedF85YWg-',
	StatusControlsActive: '_34h6DWTGNXI-',
	FormattingSpacer: '_4LS49RsLCZ8-',
	FormattingButton: 'qUcdP5G2N7c-',
};

export const EVENT_CLASSES_FALLBACK: CssClasses = {
	AppActivityDay: 'BGEtRLmyj4E-',
	AppActivityDate: 'l03g-bF3byg-',
	Rule: 'Hs72YL4Rnhk-',
	Event: 'gD19oc1L2Rg-',
	EventBody: 'jxUdB556VLE-',
	UserStatus: 'ew6U2Bxg9VQ-',
	EventHeadline: 'D9hIaX3EcCo-',
	EventActorAvatar: 'kIzUFDxii7Q-',
	SpanEvent: 'mq1PO1PVTQs-',
	ActorName: 'HPTSN1L5dx0-',
	HeadlineGameName: 'xGloYo-GDeo-',
	ActivityAchievementUnlocked: 'ZGwXZgwwKa8-',
	PrimaryAchievement: 'Gx7eqwMln4w-',
	OneAchievementRow: '_6hkiiewU4mI-',
	TwoAchievementRow: 'gHkQcnnHrhU-',
	PartnerEvent: 'mODD0iSWLEQ-',
	PartnerEventLargeUpdate: 'Mfwu5QaGDfk-',
	LeftSideMajorUpdateBar: 'hje5SXfbNfg-',
	PartnerEventMediumImage_Container: 'ZuNCnLlCLBQ-',
	MediumImageContainer: 'OGViVfMoivg-',
	PartnerEventMediumImage_Image: 'jHGLzfnvP8E-',
	PartnerEventMediumImage_Contents: 'SpRtv0wS-7M-',
	PartnerEventMediumImage_TextColumn: 'PrjFLP5YZ5M-',
	PartnerEventMediumImage_Title: '_6-wHo76az40-',
	PartnerEventMediumImage_Summary: 'wbXOK7LMIF8-',
	PartnerEventType: 'A7rEq-tpG-s-',
	PartnerEventFeatured: 'G-ZtQEPcmLk-',
	PartnerEventLargeImage_Container: 'mfVnvBmTnpI-',
	PartnerEventLargeImage_Contents: 'quhC2WbXdcw-',
	ImageContainer: 'ohPAE9ZJkpQ-',
	PartnerEventLargeImage_Image: '_2IK79p-rrQ8-',
	Blur: 'sHuJmoG9cKY-',
	PartnerEventLargeImage_Title: 't7Sb6OVp1wY-',
	PartnerEventLargeImage_Summary: 'xDqJaa6stbU-',
	PartnerEventLargeImage_TextColumn: 'Sol0cpiF5gU-',
	PartnerEventLargeUpdate_Contents: 'Ck-L8pk6Kok-',
};

export const POST_CLASSES_FALLBACK: CssClasses = {
	PostTextEntry: 'oFIS05jaupg-',
	PostTextEntryArea: '_3hcvNUmPUSU-',
	Controls: '_7KEBQ6ILfcM-',
	Active: 'Q8AOXf9CBtw-',
	FormattingSpacer: 'TWqAqeTQl4Q-',
	EmoticonButton: 'BCC9TVr8XcI-',
	PostButton: '_4zOfrIgara8-',
	Label: 'QGtfokYwNFU-',
	Enabled: 'mVFkbKfd5Ic-',
};

export const ACH_CLASSES_FALLBACK: CssClasses = {
	AchievementHoverContainer: 'hQnSW7-N0T8-',
	Icon: 'aRYsvwVJVEc-',
	TextSection: '_5uKxIzwAE-U-',
	Name: 'wbX1SNFc-dk-',
	Desc: 'ZwALGlXkFIw-',
	Featured: 'WDeStG3BNfE-',
	Achieved: 'lYnYQQRYlyI-',
	HighlightDiv: 'z6sl2O9fNqw-',
	UnlockedLabel: 'XBJQJ9hzHpI-',
	UnlockedLabelPercent: 'UUwtu-7VI8U-',
	AchievementProgressContainer: '_3ns9185LizH61StaAXuAp6',
	AchievementProgress: 'HFPHZR2OIsY-',
	SingleAchievementProgressBar: 'Al5-rWWb-E0-',
};

export const PLAYBAR_CLASSES_FALLBACK: CssClasses = {
	Container: 'Aq5NYlWgszU-',
	InPage: 'xs-pwV5Sklo-',
	GameStatsSection: 'DX26wbzR1iU-',
	GameStat: 'pcJlQbCSw0s-',
	GameStatIconForced: 'yiOeIxYkHYk-',
	PlaytimeIconForced: 'dVJ6UkNGIqg-',
	GameStatRight: 'gQw-04bIsx0-',
	HideWhenNarrow: 'GqNV3MJ9--k-',
	PlayBarLabel: 'uTs6uvkNsJc-',
	PlayBarDetailLabel: '_2a1N51LfkC0-',
	LastPlayed: '-VCaHeSjjEY-',
	LastPlayedInfo: '_4EzdSLE1Rtk-',
	Playtime: 'lMK7gi3by4c-',
	PlayBarCloudStatusContainer: 'YvbUiZ0gOVA-',
	CloudIconSVG: 'MM-IDQ0LGKM-',
	CloudStatusIcon: 'P5EjdmRjmj0-',
	CloudStatusLabel: '_3mmwkeZuHuQ-',
	CloudStatusRow: '_705czaYU-Ik-',
	ControllerSupportInfo: 'xxbySpsch7Y-',
	ControllerSupportRow: 'TLM4DKE9Y68-',
	DetailsProgressContainer: 'WIWglS74Z0M-',
	DetailsProgressBar: 'kEXFYX9Rzf8-',
	AppButtonsContainer: 'gEMzlQsynR0-',
	MenuButton: '_9bDYflwE-1c-',
	MenuActive: 'sCtpdj7UagM-',
	DotDotDot: 'nGfNdi7nHMw-',
	FavoriteButton: '_5cKft2zKqVk-',
	ControllerConfigButton: 'a2fZdFfqFXY-',
	SuperimposedGridItems: 'zYBiAqKq8tI-',
	Visible: 'JSJnzULAMjE-',
	// Native achievement play-bar classes (Steam's current desktop UI).
	MiniAchievements: 'HKa8vVMXnTk-',
	AchievementSVG: '_8UtT01H9PIw-',
	GameStatIcon: 'mm2G4jPX0l0-',
	AchievementProgressRow: 'gTxtccuW20w-',
	AchievementCountLabel: 'RNU2HDS6Af4-',
	AchievementRight: '',
	AchievementLabel: '',
};

export const GAME_INFO_OUTER_CLASSES_FALLBACK: CssClasses = {
	AppGameInfoContainer: '_4kRDxEI2EMY-',
	AppDetailsExpanded: 's7FS9n7C6Ds-',
	AppDetailsCollapsed: 'ZJZjiTV1czE-',
	Glassy: 'QdqXo1PG9fk-',
	GameInfoShadow: 'bj4N-kC5Y8E-',
};

/** Library Home portrait/card classes. These are resolved dynamically; the
 * fallback only covers the Steam client build against which this release was
 * verified. Keeping this small avoids depending on the complete card layout. */
export const APP_PORTRAIT_CLASSES_FALLBACK: CssClasses = {
	LibraryItemBox: '_8yMpZzQWXLQ-',
	PlaytimeDetails: 'mMY4RL6XOF8-',
	PlayedRecent: 'TWe-fCnvkV0-',
	PlayedTotal: 'vUYEotW5MJo-',
};

export const GAME_INFO_CLASSES_FALLBACK: CssClasses = {
	Container: '_1Xf7shL-iHY-',
	InnerContainer: 'cqJul5CqzuU-',
	SectionContainer: 'hl0d3nd8kys-',
	Portrait: 'l7lg4qCRHE8-',
	BoxArt: 'W9n6qGCoZlE-',
	Description: 'bmnzKJIt-5g-',
	GameDescription: 'xftA50eui60-',
	Stats: 'jzBHd10XbDk-',
	AssociationList: 'ZAmWxH6K-8w-',
	Association: 'TTOn0ilVJjs-',
	Name: '-Y4PrnXqt4U-',
	Release: 'ktt26aUzKuA-',
	Label: 'bfggE5BTP3Y-',
	Date: '_0iRIqjkzKK8-',
	FeaturesList: 'rwAR5Wjn4Ho-',
};

export const LINKS_BAR_CLASSES_FALLBACK: CssClasses = {
	LinksSection: 'dK5e9X-GnA8-',
	LinksSectionBody: 'vUFJxjNDCIM-',
	InnerContainer: 'VOsnySr5iHs-',
	Links: '_7f4Zwi0wQiQ-',
	LinkInner: 'uvXRQ054wNo-',
	Anchor: 'BkYwzsc5k-w-',
	Link: '_3SZtknmYAk4-',
	Label: 'JR-fafE2ldk-',
	MenuButton: 'bmNe8VVYDpk-',
};

export interface ResolvedCssClasses {
	classes: CssClasses;
	native: boolean;
}

export function resolveClassModule(predicate: (m: any) => boolean, fallback: CssClasses, doc?: Document): ResolvedCssClasses {
	return resolveSteamClassModule(predicate, fallback, doc);
}

/**
 * Compatibility helper for modules that only need the resolved class map.
 * New native-UI code should prefer the explicit `*_CLASS_MODULE()` accessors
 * so it can distinguish a live Steam module from a stale hash fallback.
 */
export function resolveClasses(predicate: (m: any) => boolean, fallback: CssClasses, doc?: Document): CssClasses {
	return resolveClassModule(predicate, fallback, doc).classes;
}

export const LIBRARY_SIDEBAR_ENTRY_CLASSES = (doc?: Document): CssClasses =>
	resolveClassModule(
		module => module.GameListEntryContainer && module.GameListEntryName && module.GameIcon,
		LIBRARY_SIDEBAR_ENTRY_CLASSES_FALLBACK,
		doc,
	).classes;

export const LIBRARY_SIDEBAR_CLASSES = (doc?: Document): CssClasses =>
	resolveClassModule(
		module => module.Container && module.GameListHomeAndSearch && module.CollectionsButton,
		LIBRARY_SIDEBAR_CLASSES_FALLBACK,
		doc,
	).classes;

export const FEED_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.ActivityFeedContainer && module.FetchMoreContainer && module.ViewLastNews,
		FEED_CLASSES_FALLBACK,
		doc,
	);

export const EVENT_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.AppActivityDay && module.EventHeadline && module.ActivityAchievementUnlocked,
		EVENT_CLASSES_FALLBACK,
		doc,
	);

export const ACH_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.AchievementHoverContainer && module.UnlockedLabel && module.SingleAchievementProgressBar,
		ACH_CLASSES_FALLBACK,
		doc,
	);

export const POST_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.PostTextEntryArea && module.EmoticonButton && module.PostButton,
		POST_CLASSES_FALLBACK,
		doc,
	);

export const PLAYBAR_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.PlayBarDetailLabel
			&& module.GameStatsSection
			&& module.PlayBarCloudStatusContainer
			&& module.AppButtonsContainer
			&& module.InPage
			&& module.MenuButton,
		PLAYBAR_CLASSES_FALLBACK,
		doc,
	);

export const GAME_INFO_OUTER_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.AppGameInfoContainer
			&& module.AppDetailsExpanded
			&& module.AppDetailsCollapsed
			&& module.GameInfoShadow,
		GAME_INFO_OUTER_CLASSES_FALLBACK,
		doc,
	);

export const APP_PORTRAIT_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.LibraryItemBox
			&& module.PlaytimeDetails
			&& module.PlayedRecent
			&& module.PlayedTotal,
		APP_PORTRAIT_CLASSES_FALLBACK,
		doc,
	);

export const GAME_INFO_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.InnerContainer
			&& module.SectionContainer
			&& module.GameDescription
			&& module.Portrait
			&& module.FeaturesList
			&& module.AssociationList,
		GAME_INFO_CLASSES_FALLBACK,
		doc,
	);

export const LINKS_BAR_CLASS_MODULE = (doc?: Document): ResolvedCssClasses =>
	resolveClassModule(
		module => module.LinksSection && module.Link && module.Links && module.LinkInner,
		LINKS_BAR_CLASSES_FALLBACK,
		doc,
	);

export const FEED_CLASSES = (doc?: Document): CssClasses => FEED_CLASS_MODULE(doc).classes;
export const EVENT_CLASSES = (doc?: Document): CssClasses => EVENT_CLASS_MODULE(doc).classes;
export const ACH_CLASSES = (doc?: Document): CssClasses => ACH_CLASS_MODULE(doc).classes;
export const POST_CLASSES = (doc?: Document): CssClasses => POST_CLASS_MODULE(doc).classes;
export const PLAYBAR_CLASSES = (doc?: Document): CssClasses => PLAYBAR_CLASS_MODULE(doc).classes;
export const GAME_INFO_OUTER_CLASSES = (doc?: Document): CssClasses => GAME_INFO_OUTER_CLASS_MODULE(doc).classes;
export const APP_PORTRAIT_CLASSES = (doc?: Document): CssClasses => APP_PORTRAIT_CLASS_MODULE(doc).classes;
export const GAME_INFO_CLASSES = (doc?: Document): CssClasses => GAME_INFO_CLASS_MODULE(doc).classes;
export const LINKS_BAR_CLASSES = (doc?: Document): CssClasses => LINKS_BAR_CLASS_MODULE(doc).classes;

/**
 * Clear resolved module caches after a Steam UI context reset. This is useful
 * when the client recreates its shared JS context after an update/reload.
 */
export function resetResolvedCssClassModules(): void {
	resetSteamClassModuleCache();
}
