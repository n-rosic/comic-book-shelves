import roles from '../data/roles.json'

export interface Person {
  name: string
  role: string
}

const { exceptions, ...ROLE_NAMES } = roles
const EXCEPTIONS: Record<string, Record<string, string>> = exceptions
const ROLE_OF = new Map(Object.entries(ROLE_NAMES).flatMap(([role, names]) => names.map((name) => [name, role])))

/** Writers who also drew the comic. Goodreads gives one role per name, so these are named here, by comic id. */
const ALSO_DREW: Record<string, string> = { '49548057': 'John Byrne', '54440052': 'Barry Windsor-Smith' }

/**
 * Who did what. The first name is the original author, as in the owner's Goodreads list.
 * The library export calls everybody else "Author" too, translators included, so those
 * get their role from data/roles.json, or count as illustrators when they are not in it.
 */
export const peopleOf = ({ id, people }: { id: string; people: Person[] }): Person[] =>
  people.flatMap((person, i) => {
    if (person.role !== 'Author') return person
    const role = EXCEPTIONS[id]?.[person.name] ?? (i === 0 ? 'Author' : (ROLE_OF.get(person.name) ?? 'Illustrator'))
    const known = { name: person.name, role }
    return ALSO_DREW[id] === person.name ? [known, { name: person.name, role: 'Illustrator' }] : known
  })
