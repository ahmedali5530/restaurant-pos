import { Button } from "@/components/common/input/button.tsx";
import { useAtom } from "jotai";
import { appState } from "@/store/jotai.ts";
import { useTranslation } from "react-i18next";
import { Copy, GitBranch, MagnifyingGlass, PencilSimple, Trash } from "@phosphor-icons/react";

export const MenuActions = () => {
  const [, setState] = useAtom(appState);
  const { t } = useTranslation('menu');

  return (
    <div className="flex gap-3 p-3 items-center border-t">
      <Button size="lg" variant="primary" icon={Copy}>{t('actions.repeat')}</Button>
      <Button size="lg" variant="primary" icon={PencilSimple}>{t('actions.modify')}</Button>
      <span className="bg-neutral-400 h-[48px] w-[2px]"></span>
      <Button size="lg" variant="danger" icon={Trash}>{t('actions.delete')}</Button>
      <Button size="lg" variant="danger" icon={Trash} onClick={() => setState(prev => ({
        ...prev,
        cart: []
      }))}>{t('actions.deleteAll')}</Button>
      <span className="bg-neutral-400 h-[48px] w-[2px]"></span>
      <Button size="lg" variant="primary" icon={MagnifyingGlass}>{t('actions.search')}</Button>
      <Button size="lg" variant="success" icon={GitBranch}>{t('actions.split')}</Button>
    </div>
  );
}
