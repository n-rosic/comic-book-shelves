import roles from '../data/roles.json'

export interface Person {
  name: string
  role: string
}

const { exceptions, ...ROLE_NAMES } = roles
const EXCEPTIONS: Record<string, Record<string, string>> = exceptions
const ROLE_OF = new Map(Object.entries(ROLE_NAMES).flatMap(([role, names]) => names.map((name) => [name, role])))

/**
 * Who did what. The first name is the original author, as in the owner's Goodreads list.
 * The library export calls everybody else "Author" too, translators included, so those
 * get their role from data/roles.json, or count as illustrators when they are not in it.
 */
export const peopleOf = ({ id, people }: { id: string; people: Person[] }): Person[] =>
  people.map((person, i) => {
    if (person.role !== 'Author') return person
    const role = EXCEPTIONS[id]?.[person.name] ?? (i === 0 ? 'Author' : (ROLE_OF.get(person.name) ?? 'Illustrator'))
    return { name: person.name, role }
  })
