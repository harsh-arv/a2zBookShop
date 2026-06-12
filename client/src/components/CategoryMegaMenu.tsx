import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ChevronUp, ChevronDown, Loader2 } from "lucide-react";
import { generateBookSlug } from "@/lib/slugUtils";
import type { Book, Category, SubCategory } from "@/types";

interface CategoryMegaMenuProps {
  /** Called after a category or subcategory is selected (e.g. to close the menu). */
  onNavigate?: () => void;
}

const BOOKS_PER_PAGE = 1;

/**
 * Full-width "sitemap" mega menu — every category and its subcategories are
 * visible simultaneously in a responsive column grid so users can navigate
 * anywhere in one click without first selecting a category.
 *
 * Layout:
 *  • Left  — category + subcategory grid
 *  • Right — featured book covers vertical carousel
 */
export default function CategoryMegaMenu({ onNavigate }: CategoryMegaMenuProps) {
  const [, setLocation] = useLocation();
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: allSubCategories = [] } = useQuery<SubCategory[]>({
    queryKey: ["/api/subcategories"],
  });

  const { data: featuredData } = useQuery<{ books: Book[] }>({ 
    queryKey: ["/api/books?featured=true&limit=10"],
  });
  const featuredBooks = featuredData?.books ?? [];

  // Auto-advance every 5 s; resets when user manually navigates (resetKey bump)
  useEffect(() => {
    if (featuredBooks.length <= BOOKS_PER_PAGE) return;
    const id = setInterval(() => {
      setCarouselIndex((i) =>
        i + BOOKS_PER_PAGE >= featuredBooks.length ? 0 : i + BOOKS_PER_PAGE
      );
    }, 5000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featuredBooks.length, resetKey]);

  // Group subcategories by categoryId for O(1) lookup
  const subCategoriesByCategory = useMemo(() => {
    const map = new Map<number, SubCategory[]>();
    for (const sub of allSubCategories) {
      const list = map.get(sub.categoryId) ?? [];
      list.push(sub);
      map.set(sub.categoryId, list);
    }
    return map;
  }, [allSubCategories]);

  const sortedCategories = useMemo(
    () =>
      [...categories].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name),
      ),
    [categories],
  );

  const visibleCategories = useMemo(
    () =>
      sortedCategories.map((c) => ({
        category: c,
        subs: subCategoriesByCategory.get(c.id) ?? [],
      })),
    [sortedCategories, subCategoriesByCategory],
  );

  // Manual nav — bumps resetKey so the 5s timer restarts from this position
  const navTo = (nextIndex: number) => {
    setCarouselIndex(nextIndex);
    setResetKey((k) => k + 1);
  };
  const goToCatalog = () => { setLocation(`/catalog`); onNavigate?.(); };
  const goToCategory = (categoryId: number) => { setLocation(`/catalog?categoryId=${categoryId}`); onNavigate?.(); };
  const goToSubcategory = (categoryId: number, subCategoryId: number) => {
    setLocation(`/catalog?categoryId=${categoryId}&subCategoryId=${subCategoryId}`);
    onNavigate?.();
  };
  const goToBook = (book: Book) => {
    setLocation(`/books/${generateBookSlug(book.title, book.id)}`);
    onNavigate?.();
  };


  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span className="text-sm">Loading categories…</span>
      </div>
    );
  }

  if (sortedCategories.length === 0) {
    return <div className="py-16 text-center text-sm text-gray-500">No categories available.</div>;
  }

  return (
    <div className="flex gap-6 h-[360px]">

      {/* ── Left: category grid ── */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        {/* header */}
        <div className="flex items-center justify-between flex-shrink-0">
          <p className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold">All Categories</p>
          <button
            type="button"
            onClick={goToCatalog}
            className="text-xs font-medium text-primary-aqua hover:underline"
          >
            Browse all books
          </button>
        </div>
        {/* scrollable grid */}
        <div className="flex-1 overflow-y-auto min-h-0 pr-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-8 gap-y-6 pb-1">
            {visibleCategories.map(({ category, subs }) => (
              <div key={category.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => goToCategory(category.id)}
                  className="w-full text-left text-sm font-semibold text-gray-900 hover:text-primary-aqua transition-colors truncate mb-2 pb-1.5 border-b border-gray-100"
                >
                  {category.name}
                </button>
                <div className="space-y-1">
                  {subs.length === 0 && <span className="text-xs text-gray-300">—</span>}
                  {subs.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => goToSubcategory(category.id, sub.id)}
                      className="block w-full text-left text-xs text-gray-500 hover:text-primary-aqua transition-colors py-0.5 truncate"
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: featured book covers carousel ── */}
      {featuredBooks.length > 0 && (
        <div className="w-[20%] flex-shrink-0 border-l border-gray-100 pl-5 flex flex-col gap-2">
          <p className="text-[10px] uppercase tracking-widest text-primary font-semibold flex-shrink-0">
            Featured
          </p>

          {/* up arrow */}
          <button
            type="button"
            onClick={() => navTo(Math.max(0, carouselIndex - BOOKS_PER_PAGE))}
            disabled={carouselIndex === 0 && featuredBooks.length <= BOOKS_PER_PAGE}
            aria-label="Previous books"
            className="flex-shrink-0 flex items-center justify-center h-6 rounded text-gray-300 hover:text-primary-aqua disabled:opacity-20 disabled:cursor-default transition-colors"
          >
            <ChevronUp className="h-4 w-4" />
          </button>

          {/* single book cover */}
          <div className="flex-1 min-h-0 flex flex-col gap-2">
            {(() => {
              const book = featuredBooks[carouselIndex];
              if (!book) return null;
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => goToBook(book)}
                  className="group relative flex-1 min-h-0 w-full rounded overflow-hidden shadow hover:shadow-lg transition-all focus:outline-none focus:ring-2 focus:ring-primary-aqua/50"
                >
                  {book.imageUrl ? (
                    <img
                      src={book.imageUrl}
                      alt={book.title}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-b from-gray-200 to-gray-300 flex items-end p-2">
                      <span className="text-[9px] text-gray-600 leading-tight line-clamp-4 font-medium">
                        {book.title}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                </button>
              );
            })()}
            {/* title + author below the cover */}
            {featuredBooks[carouselIndex] && (
              <div className="flex-shrink-0">
                <p className="text-[11px] font-semibold text-gray-800 leading-tight line-clamp-2">
                  {featuredBooks[carouselIndex].title}
                </p>
                {featuredBooks[carouselIndex].author && (
                  <p className="text-[10px] text-gray-400 truncate mt-0.5">
                    {featuredBooks[carouselIndex].author}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* dot indicators */}
          <div className="flex justify-center gap-1 flex-shrink-0">
            {Array.from({ length: Math.ceil(featuredBooks.length / BOOKS_PER_PAGE) }).map((_, p) => (
              <button
                key={p}
                type="button"
                aria-label={`Go to page ${p + 1}`}
                onClick={() => navTo(p * BOOKS_PER_PAGE)}
                className={`h-1.5 rounded-full transition-all ${
                  p === Math.floor(carouselIndex / BOOKS_PER_PAGE)
                    ? "w-4 bg-primary-aqua"
                    : "w-1.5 bg-gray-200 hover:bg-gray-300"
                }`}
              />
            ))}
          </div>

          {/* down arrow */}
          <button
            type="button"
            onClick={() => navTo(
              carouselIndex + BOOKS_PER_PAGE >= featuredBooks.length
                ? 0
                : carouselIndex + BOOKS_PER_PAGE
            )}
            aria-label="Next books"
            className="flex-shrink-0 flex items-center justify-center h-6 rounded text-gray-300 hover:text-primary-aqua transition-colors"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}

    </div>
  );
}
