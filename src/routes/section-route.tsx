import type {ComponentType, LazyExoticComponent} from 'react';
import {Navigate, useParams} from 'react-router';
import {NotFound} from '@/screens/not-found.tsx';
import {sectionChildPath} from '@/routes/posr.ts';
import {
  firstEnabledSectionPage,
  isSectionPageEnabled,
  SECTION_DEFS,
  type SectionId,
} from '@/routes/section-pages.ts';

export const SectionIndexRedirect = ({sectionId}: {sectionId: SectionId}) => {
  const section = SECTION_DEFS[sectionId];
  const first = firstEnabledSectionPage(section);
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
