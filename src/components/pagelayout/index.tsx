import Header from "../../sections/Header";
import Footer from "../../sections/Footer";
import Partner from "../../sections/Partner";
import { PromoFooterStrip } from "../promos/CorncityFestPromo";

type PageLayoutProps = {
  children: React.ReactNode;
};

const PageLayout = ({ children }: PageLayoutProps) => {
  return (
    <div>
      <Header />
      <div>{children}</div>
      {/* Corncity Fest strip, flush on top of the Partner band: it takes the
          band's mt-8 above itself and cancels it below. Off on checkout. */}
      <PromoFooterStrip className="z-[1] mt-8 -mb-8" />
      <Partner />
      <Footer promoStrip={false} />
    </div>
  );
}; 

export default PageLayout;
