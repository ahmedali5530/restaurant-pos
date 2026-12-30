import {useAtom} from 'jotai';
import {useLocation} from 'react-router';
import {appPage} from '@/store/jotai.ts';
import {usesOnScreenKeyboard} from '@/lib/on-screen-keyboard.ts';

/** True when this field should open the on-screen keyboard. */
export const useOnScreenKeyboard = (enableKeyboard?: boolean): boolean => {
  const [page] = useAtom(appPage);
  const {pathname} = useLocation();
  return Boolean(enableKeyboard) && Boolean(page.touch) && usesOnScreenKeyboard(pathname);
};
