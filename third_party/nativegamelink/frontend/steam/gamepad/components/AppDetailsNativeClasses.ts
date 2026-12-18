import type { ComponentType } from 'react';
import { backendLog } from '../../../api/backend';
import { steamWebpackRuntime, type WebpackModuleEntry } from '../../modules/SteamWebpackRuntime';
import { readPureClassFactory } from './pure-class-factory';

export type NativeClassModule = Readonly<Record<string, string>>;

export interface NativeAppDetailsClasses {
	Section: NativeClassModule | null;
	SectionHeader: NativeClassModule | null;
	Activity: NativeClassModule | null;
	ActivityEvent: NativeClassModule | null;
	Achievement: NativeClassModule | null;
	Community: NativeClassModule | null;
	TradingCard: NativeClassModule | null;
	GameInfo: NativeClassModule | null;
	GameInfoFrame: NativeClassModule | null;
	Friends: NativeClassModule | null;
	Media: NativeClassModule | null;
	Feature: NativeClassModule | null;
	Links: NativeClassModule | null;
	Review: NativeClassModule | null;
	Notes: NativeClassModule | null;
	QuickLinks: NativeClassModule | null;
	FocusRing: NativeClassModule | null;
	PostTextEntry: NativeClassModule | null;
}

type NativeClassFamily = keyof NativeAppDetailsClasses;

const signatures: Record<NativeClassFamily, readonly string[]> = {
	Section: ['pPDrGEY0Zu4-', 'EbDIB4Z1fD4-', 'zWuReAvfrRg-', 'Body', 'Highlight'],
	SectionHeader: ['dAbleiHmMlo-', 'PadLeft', 'Label', 'LabelText'],
	Activity: ['zt9a8XZk-Pw-', '-Dy3OOBrTUo-', 'htWNfomNmC8-', 'EndofFeed', 'EndRule'],
	ActivityEvent: ['Event', 'mODD0iSWLEQ-', 'PartnerEventMediumImage_Container', 'AD0M8ncMUIw-', 'A7rEq-tpG-s-'],
	Achievement: ['lmIWrepvPEk-', 'ILLA4DXJCjk-', 'tzYgvkkhCME-', 'BasicAppDetailsAchievementsSectionBody'],
	Community: ['kd02BYd1OWw-', 'S-dhVmiJMOA-', 'gBdJVA30Ado-', 'lOSmd9wxJfg-', 'ChildItem'],
	TradingCard: ['U19RDRfPCgk-', '-Eg4Kk-lyFI-', 'Card', 'CardImage', 'Title', 'bCvRBO8JSLE-'],
	GameInfo: ['Container', '-Dy3OOBrTUo-', 'hl0d3nd8kys-', 'rwAR5Wjn4Ho-', 'bx7i3QFcHWk-', 'xftA50eui60-', 'Stats', 'ZAmWxH6K-8w-', 'Release', 'Portrait', 'BoxArt'],
	GameInfoFrame: ['_4kRDxEI2EMY-', 'bj4N-kC5Y8E-', 'Glassy', 'nFKwFhN8yDg-'],
	Friends: ['FriendsSection', 'WQSNLMBAcS4-', '_5cERSY9Z42U-', 'E6PH4y7-F5w-'],
	Media: ['C7Z0ls42HrA-', '_0aqDBuJsqt4-', 'Thumbnail', 'NoRecent'],
	Feature: ['Container', 'Icon', 'ExtraMargin', 'Label'],
	Links: ['dK5e9X-GnA8-', 'vUFJxjNDCIM-', 'Links', 'Anchor', 'Link', 'Text'],
	Review: ['cbeveVxa3i0-', '_4hclIgXs-18-', 'tcJQlLeW4r4-', 'qsj2LB8fnYo-'],
	Notes: ['NoteLink', 'Untitled', '_5peTJrMiu7Y-'],
	QuickLinks: ['xc0Can-I23Y-', '-NafhA2h6Fc-', '_1Kd8Fj2p4IA-', '_072Cjg6r-Qw-'],
	FocusRing: ['_-5HDHEcJvzI-', 'FocusRing', 'blinker', 'Q-xCl052CVg-', 'IDn1jhAgIEw-', 'flash'],
	PostTextEntry: ['Mxxx6HdqW6Q-', '_3hcvNUmPUSU-', 'Controls', '_4zOfrIgara8-'],
};

interface NativeClassState {
	cache: Map<NativeClassFamily, NativeClassModule | null>;
	scanned: boolean;
	summaryCarousel: ComponentType<any> | null | undefined;
	runtimeIdentity: object;
	factoryCount: number;
}

let documentStates = new WeakMap<Document, NativeClassState>();

function ensureNativeClassRuntime(doc?: Document): { doc: Document; state: NativeClassState } | null {
	const owner = doc || (typeof document !== 'undefined' ? document : null);
	if (!owner) return null;
	try {
		const view = owner.defaultView;
		if (!view || view.closed || view.document !== owner) return null;
	} catch { return null; }
	steamWebpackRuntime.captureRuntime(owner);
	const identity = steamWebpackRuntime.getRuntimeIdentity(owner);
	if (!identity) return null;
	let state = documentStates.get(owner);
	if (!state || state.runtimeIdentity !== identity) {
		state = { cache: new Map(), scanned: false, summaryCarousel: undefined, runtimeIdentity: identity, factoryCount: -1 };
		documentStates.set(owner, state);
	}
	return { doc: owner, state };
}

function classModuleCandidates(module: WebpackModuleEntry): NativeClassModule[] {
	const exports = module.exports as any;
	const candidates = [exports, exports?.default, ...(exports && typeof exports === 'object' ? Object.values(exports) : [])];
	const result: NativeClassModule[] = [];
	for (const candidate of candidates) {
		if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || result.includes(candidate)) continue;
		result.push(candidate as NativeClassModule);
	}
	return result;
}

function matches(module: NativeClassModule, keys: readonly string[]): boolean {
	return keys.every(key => typeof module[key] === 'string' && module[key].length > 0);
}

function scanNativeAppDetailsClasses(doc: Document, state: NativeClassState): void {
	const factoryCount = steamWebpackRuntime.getModuleFactoryCount?.(doc) || 0;
	if (state.scanned && state.factoryCount === factoryCount) return;
	const modules = steamWebpackRuntime.getAllModules(doc);
	const unresolved = new Set<NativeClassFamily>(Object.keys(signatures) as NativeClassFamily[]);
	const accept = (module: WebpackModuleEntry) => {
		const candidates = classModuleCandidates(module);
		for (const family of [...unresolved]) {
			const candidate = candidates.find(value => matches(value, signatures[family]));
			if (!candidate) continue;
			state.cache.set(family, candidate);
			unresolved.delete(family);
			backendLog(`[NGL][Gamepad][AppDetails] Resolved native ${family} classes from module ${module.id}`);
		}
	};
	for (const module of modules) {
		accept(module);
		if (unresolved.size === 0) break;
	}
	// Production's require cache is private. Identify only pure CSS factories
	// with the exact presentation keys we need, at most one per missing family.
	const req = steamWebpackRuntime.getRequire?.(doc);
	if (req && unresolved.size) for (const { id, factory } of steamWebpackRuntime.getModuleFactories?.(doc) || []) {
		const literal = readPureClassFactory(factory);
		if (!literal || ![...unresolved].some(family => matches(literal, signatures[family]))) continue;
		try { if (req.m?.[id] === factory) accept({ id, exports: req(id) }); } catch {}
		if (!unresolved.size) break;
	}
	if (modules.length === 0 && state.cache.size === 0) return;
	for (const family of unresolved) state.cache.set(family, null);
	state.scanned = true;
	state.factoryCount = factoryCount;
}

export function resolveNativeAppDetailsClasses(doc?: Document): NativeAppDetailsClasses {
	const realm = ensureNativeClassRuntime(doc);
	if (realm) scanNativeAppDetailsClasses(realm.doc, realm.state);
	const cache = realm?.state.cache || new Map<NativeClassFamily, NativeClassModule | null>();
	return {
		Section: cache.get('Section') || null,
		SectionHeader: cache.get('dAbleiHmMlo-') || null,
		Activity: cache.get('Activity') || null,
		ActivityEvent: cache.get('ActivityEvent') || null,
		Achievement: cache.get('Achievement') || null,
		Community: cache.get('Community') || null,
		TradingCard: cache.get('lqgc9H7veXM-') || null,
		GameInfo: cache.get('GameInfo') || null,
		GameInfoFrame: cache.get('GameInfoFrame') || null,
		Friends: cache.get('Friends') || null,
		Media: cache.get('Media') || null,
		Feature: cache.get('Feature') || null,
		Links: cache.get('Links') || null,
		Review: cache.get('Review') || null,
		Notes: cache.get('Notes') || null,
		QuickLinks: cache.get('QuickLinks') || null,
		PostTextEntry: cache.get('Mxxx6HdqW6Q-') || null,
		FocusRing: cache.get('FocusRing') || null,
	};
}

export const FALLBACK_FOCUS_RING_CLASSES: Readonly<{
	FocusRingRoot: string;
	FocusRing: string;
	flash: string;
	growOutline: string;
	fadeOutline: string;
	blinker: string;
}> = {
	FocusRingRoot: '_-5HDHEcJvzI-',
	FocusRing: 'bXqaBMkoZYQ-',
	flash: 'F4iMazsk4Ow-',
	growOutline: 'Q-xCl052CVg-',
	fadeOutline: 'IDn1jhAgIEw-',
	blinker: 'TVMTQqTl2sY-',
};

/** Steam's AppDetails carousel is not the public Millennium Carousel. */
export function resolveNativeSummaryCarousel(doc?: Document): ComponentType<any> | null {
	const realm = ensureNativeClassRuntime(doc);
	if (!realm) return null;
	const { state } = realm;
	if (state.summaryCarousel !== undefined) return state.summaryCarousel;
	const modules = steamWebpackRuntime.getAllModules(realm.doc);
	if (modules.length === 0) return null;
	for (const module of modules) {
		const exports = module.exports as any;
		const candidates = [exports, exports?.default, ...(exports && typeof exports === 'object' ? Object.values(exports) : [])];
		for (const candidate of candidates) {
			const prototype = typeof candidate === 'function' ? candidate.prototype : null;
			if (!prototype || typeof prototype.ScrollToElement !== 'function' || typeof prototype.UpdateScrollArrows !== 'function') continue;
			state.summaryCarousel = candidate as ComponentType<any>;
			backendLog(`[NGL][Gamepad][AppDetails] Resolved native BoxCarousel from module ${module.id}`);
			return state.summaryCarousel;
		}
	}
	state.summaryCarousel = null;
	return null;
}

/** Omit doc only for full plugin teardown; runtime resets must name their owner. */
export function clearNativeAppDetailsClassCache(doc?: Document): void {
	if (doc) documentStates.delete(doc);
	else documentStates = new WeakMap<Document, NativeClassState>();
}
