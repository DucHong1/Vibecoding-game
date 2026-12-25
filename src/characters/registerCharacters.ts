import { CharacterRegistry } from './CharacterRegistry'
import { blazeCharacter } from './data/blaze'
import { frostCharacter } from './data/frost'
import { thunderCharacter } from './data/thunder'

export const characterRegistry = new CharacterRegistry()

characterRegistry.register(blazeCharacter)
characterRegistry.register(frostCharacter)
characterRegistry.register(thunderCharacter)
