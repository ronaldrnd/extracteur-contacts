# Extracteur de contacts

Une petite librairie TypeScript qui relève les coordonnées dans un texte : adresses email, téléphones français, numéros SIREN et SIRET. Elle vérifie la clé de contrôle des numéros d'entreprise et dit lesquels sont faux.

Je l'ai écrite pour mon portfolio. Un agent qui lit une page de contact ou des mentions légales doit en sortir des coordonnées propres, et un numéro SIRET mal recopié fausse toute la suite d'un traitement.

## Ce qu'elle fait

- Les emails sont mis en minuscules et les doublons retirés.
- Les téléphones français sont reconnus dans leurs écritures courantes (`06 39 98 12 34`, `06.39.98.12.34`, `+33 6 39 98 12 34`, `0033 6 39 98 12 34`) et ramenés au format international.
- Les numéros SIREN (9 chiffres) et SIRET (14 chiffres) sont vérifiés par la clé de Luhn. Les établissements de La Poste suivent une règle à part, qui est prise en compte.
- Un téléphone n'est pas lu comme un numéro d'entreprise, et l'inverse non plus.

Le code n'a aucune dépendance. Il tourne dans un navigateur comme sur un serveur.

## Exemple

```ts
import { extractContacts } from "./src/extract";

extractContacts(`
  Menuiserie Exemple, 4 rue des Essais, 69000 Lyon
  Devis : contact@menuiserie-exemple.fr
  Atelier 04 65 71 12 34, portable 06.39.98.12.34
  SIRET 123 456 782 00010, ancien SIREN 123 456 789
`);
```

Résultat :

```json
{
  "emails": ["contact@menuiserie-exemple.fr"],
  "phones": ["+33465711234", "+33639981234"],
  "companyIds": [
    { "kind": "SIRET", "value": "12345678200010", "valid": true },
    { "kind": "SIREN", "value": "123456789", "valid": false }
  ]
}
```

Les coordonnées de cet exemple sont fictives.

## Lancer les tests

```bash
pnpm install
pnpm test
pnpm typecheck
```

Chaque règle a son test dans `src/extract.test.ts`.

## Ce qu'elle ne fait pas

- Elle ne reconnaît que les téléphones français.
- La clé de contrôle dit qu'un numéro est bien formé. Elle ne dit pas que l'entreprise existe. Pour le savoir, il faut interroger le répertoire Sirene de l'Insee.

## Licence

MIT. Voir `LICENSE`.
