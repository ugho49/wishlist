import { LegalContact, LegalPage, LegalSection } from './LegalPage';

export const LegalNoticePage = () => (
  <LegalPage title="Mentions légales" updatedAt="25 décembre 2026">
    <LegalSection title="Éditeur">
      <p>
        Wishlist (wishlistapp.fr) est édité par un particulier, à titre non professionnel, qui garde l'anonymat que
        permet l'article 1-1 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique.
      </p>
    </LegalSection>

    <LegalSection title="Hébergeurs">
      <p>
        <strong>Le site et les images envoyées</strong> (Firebase)&nbsp;:
      </p>
      <address className="not-italic">
        Google Ireland Limited
        <br />
        Gordon House, Barrow Street
        <br />
        Dublin 4, Irlande
      </address>

      <p>
        <strong>Le serveur de l'application</strong>&nbsp;:
      </p>
      <address className="not-italic">
        OVH SAS
        <br />2 rue Kellermann
        <br />
        59100 Roubaix, France
      </address>
    </LegalSection>

    <LegalSection title="Contenus">
      <p>
        Les listes, souhaits et images sont publiés par les utilisateurs, qui en restent responsables. Pour signaler un
        contenu illicite, écrivez à l'adresse ci-dessous en indiquant la page où il se trouve et ce qui pose problème.
      </p>
    </LegalSection>

    <LegalContact>Pour toute question sur le site ou son contenu, écrivez à</LegalContact>
  </LegalPage>
);
