import type {ComponentType, LazyExoticComponent} from 'react';
import {Navigate, useParams} from 'react-router';
import {useAtomValue} from 'jotai';
import {NotFound} from '@/screens/not-found.tsx';
import {sectionChildPath} from '@/routes/posr.ts';
import {appPage} from '@/store/jotai.ts';
import {getUserModules, moduleMatchCandidates} from '@/lib/access.rules.ts';
import {
  enabledSectionPages,
  firstEnabledSectionPage,
  isSectionPageEnabled,
  SECTION_DEFS,
  type SectionId,
} from '@/routes/section-pages.ts';

const userCanOpenModule = (user: unknown, moduleId: string) => {
  const roles = getUserModules(user as any);
  return moduleMatchCandidates(moduleId).some((candidate) => roles.includes(candidate));
};

export const SectionIndexRedirect = ({sectionId}: {sectionId: SectionId}) => {
  const section = SECTION_DEFS[sectionId];
  const {user} = useAtomValue(appPage);
  const pages = enabledSectionPages(section);
  const allowed = sectionId === 'loyalty'
    ? pages.find((key) => userCanOpenModule(user, section.pages[key].module))
    : undefined;
  const first = allowed ?? firstEnabledSectionPage(section);
  if (!first) {
    return <NotFound/>;
  }
  return <Navigate to={sectionChildPath(section.base, first)} replace/>;
};

export const SectionScreen = ({
  sectionId,
  Comp,
}: {
  sectionId: SectionId;
  Comp: LazyExoticComponent<ComponentType<any>> | ComponentType<any>;
}) => {
  const {page} = useParams<{page: string}>();
  const section = SECTION_DEFS[sectionId];
  const def = page ? section.pages[page] : undefined;
  if (!page || !def || !isSectionPageEnabled(def)) {
    return <NotFound/>;
  }
  return <Comp/>;
};
