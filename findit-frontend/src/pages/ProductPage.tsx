import { Link, useParams } from 'react-router-dom';
import { PackageSearch } from 'lucide-react';
import ProductDetail from '../components/ProductDetail';
import { Empty } from './PageShell';
import { CATEGORIES, PRODUCTS } from '../data/products';
import { ROUTES, routePath } from '../lib/route';
import type { CardActionProps, CategoryId, Product } from '../types';

interface ProductPageProps {
  catalog: Map<string, Product>;
  searchItems: Product[];
  savedIds: string[];
  onSave: (id: string) => void;
  onBack: () => void;
  onSearch: (query: string) => void;
  onHistory: (product: Product) => void;
  cardProps: (p: Product) => CardActionProps;
}

export default function ProductPage({
  catalog,
  searchItems,
  savedIds,
  onSave,
  onBack,
  onSearch,
  onHistory,
  cardProps,
}: ProductPageProps) {
  const { id } = useParams<{ id: string }>();
  const detail = id ? catalog.get(decodeURIComponent(id)) : undefined;

  if (!detail) {
    return (
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-16 lg:px-6">
        <Empty
          icon={PackageSearch}
          title="We couldn't find that product"
          body="It may have left the stores' listings, or the link is from an old search. Try searching for it again."
        >
          <Link to={ROUTES.home} className="btn-primary">
            Back to search
          </Link>
          <Link to={routePath('deals')} className="btn-outline px-4">
            See today's deals
          </Link>
        </Empty>
      </main>
    );
  }

  const handleCategory = (c: Exclude<CategoryId, 'electronics'>) => {
    onSearch(CATEGORIES.find((x) => x.id === c)?.query || c);
  };

  const similar = (detail.live ? searchItems : PRODUCTS)
    .filter((p) => p.category === detail.category && p.id !== detail.id)
    .sort((a, b) => b.match - a.match)
    .slice(0, 4);

  return (
    <main className="flex-1 pb-16">
      <ProductDetail
        product={detail}
        onBack={onBack}
        onCategory={handleCategory}
        onHistory={onHistory}
        saved={savedIds.includes(detail.id)}
        onSave={onSave}
        cardProps={cardProps}
        similar={similar}
      />
    </main>
  );
}
