import { Button } from "@/components/common/input/button.tsx";
import { useAtom } from "jotai";
import { appState } from "@/store/jotai.ts";
import { useTranslation } from "react-i18next";
import { CopyIcon, GitBranchIcon, MagnifyingGlassIcon, PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";

export const MenuActions = () => {
  const [, setState] = useAtom(appState);
  const { t } = useTranslation('menu');

  return (
    <div className="flex gap-3 p-3 items-center border-t">
      <Button size="lg" variant="primary" icon={CopyIcon}>{t('actions.repeat')}</Button>
      <Button size="lg" variant="primary" icon={PencilSimpleIcon}>{t('actions.modify')}</Button>
      <span className="bg-neutral-400 h-[48px] w-[2px]"></span>
      <Button size="lg" variant="danger" icon={TrashIcon}>{t('actions.delete')}</Button>
      <Button size="lg" variant="danger" icon={TrashIcon} onClick={() => setState(prev => ({
        ...prev,
        cart: []
      }))}>{t('actions.deleteAll')}</Button>
      <span className="bg-neutral-400 h-[48px] w-[2px]"></span>
      <Button size="lg" variant="primary" icon={MagnifyingGlassIcon}>{t('actions.search')}</Button>
      <Button size="lg" variant="success" icon={GitBranchIcon}>{t('actions.split')}</Button>
    </div>
  );
}
