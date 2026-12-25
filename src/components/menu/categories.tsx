import { cn } from "@/lib/utils.ts";
import { useAtom } from "jotai";
import { appSettings, appState } from "@/store/jotai.ts";
import ScrollContainer from 'react-indiana-drag-scroll'
import {CSSProperties, useEffect, useMemo} from "react";
import {resolveMenuAwareData} from "@/lib/menu.resolver.ts";
import {menuTileStyle} from "@/lib/menu-tile-style.ts";


export const MenuCategories = () => {
  const [settings] = useAtom(appSettings);
  const [state, setState] = useAtom(appState);

  const {categories} = useMemo(() => (
    resolveMenuAwareData({
      categories: settings.categories,
      dishes: settings.dishes,
      menus: settings.menus
    })
  ), [settings.categories, settings.dishes, settings.menus]);

  useEffect(() => {
    const currentCategoryExists = categories.some(
      category => category.id?.toString() === state.category?.id?.toString()
    );

    if (categories.length > 0 && (!state.category || !currentCategoryExists)) {
      setState(prev => ({
        ...prev,
        category: categories[0]
      }));
      return;
    }

    if (categories.length === 0 && state.category) {
      setState(prev => ({
        ...prev,
        category: undefined
      }));
    }
  }, [categories, state.category]);

  const categoryClasses = 'flex-auto whitespace-nowrap !h-[56px] pressable rounded-full px-5';
  const categoryStyles = {
    '--padding': '0 1.25rem'
  } as CSSProperties;

  return (
    <div data-testid="menu-categories" className="min-w-0 w-full">
      <ScrollContainer className="flex flex-row gap-1 p-1" mouseScroll>
        {categories.map((item, index) => {
          const selected = state?.category?.id?.toString() === item?.id?.toString();
          const custom = menuTileStyle(item);
          return (
          <button
            key={index}
            type="button"
            data-testid={`menu-category-${index}`}
            className={cn(
              categoryClasses,
              selected && !custom ? 'bg-gradient' : 'bg-surface-elevated border-3 border-transparent select-none',
              selected && custom && 'ring-2 ring-warning'
            )}
            onClick={() => setState(prev => ({
              ...prev,
              category: item
            }))}
            style={{
              ...categoryStyles,
              ...custom,
            }}
          >
            {item.name}
          </button>
          );
        })}
      </ScrollContainer>
    </div>
  )
}
