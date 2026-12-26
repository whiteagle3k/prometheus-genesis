"""One lightweight Prometheus entity per living actor in a simulation lane."""
import asyncio
from contextlib import redirect_stdout
import io
import json
import logging
from pathlib import Path
import sys

# Prometheus startup messages must never mix with the worker's line protocol.
with redirect_stdout(io.StringIO()):
    from core.entity.population import Population, UtilityEntity
    from core.feed.feed import ExoFeed


POLICY = json.loads((Path(__file__).resolve().parents[1] / 'src/utility.json').read_text())


class Participant(UtilityEntity):
    """Genesis binds a species policy to the framework's utility runtime."""

    def __init__(self, instance_id):
        super().__init__(instance_id, rules={k: v for k, v in POLICY[self.role].items()
                                             if k not in self.excluded},
                         bias=POLICY['types'][type(self).__name__],
                         cues=POLICY['signals'], inertia=3)


class Animal(Participant):
    role = 'animal'
    excluded = ('track',)


class Carnivore(Animal):
    excluded = ('browse',)


class Human(Participant):
    role = 'person'
    excluded = ()


# Species coefficients live in the shared policy. Ancestry remains continuous
# in the world and never sets intelligence, preferences or aptitude here.
class RedDeer(Animal):
    profile = 0


class WildBoar(Animal):
    profile = 1


class MountainHare(Animal):
    profile = 2


class EuropeanBison(Animal):
    profile = 3


class AlpineIbex(Animal):
    profile = 4


class Moose(Animal):
    profile = 5


class RedFox(Carnivore):
    profile = 6


class GrayWolf(Carnivore):
    profile = 7


class BrownBear(Carnivore):
    profile = 8


class StraightTuskedElephant(Animal):
    profile = 9


class WoollyMammoth(Animal):
    profile = 10


class HomoSapiens(Human):
    profile = 11


class Neanderthal(Human):
    profile = 12


class Denisovan(Human):
    profile = 13


class MixedAncestry(Human):
    profile = 14


class LocalGroup(Participant):
    role = 'group'
    excluded = ()


class BrownTroutSchool(LocalGroup):
    profile = 15


class GraylingSchool(LocalGroup):
    profile = 16


class WoodMouseColony(LocalGroup):
    profile = 17


CLASSES = (RedDeer, WildBoar, MountainHare, EuropeanBison, AlpineIbex, Moose,
           RedFox, GrayWolf, BrownBear, StraightTuskedElephant, WoollyMammoth,
           HomoSapiens, Neanderthal, Denisovan, MixedAncestry,
           BrownTroutSchool, GraylingSchool, WoodMouseColony)
assert all(cls.profile == i and cls.__name__ == name
           for i, (cls, name) in enumerate(zip(CLASSES, POLICY['types'], strict=True)))


async def serve():
    logging.disable(logging.INFO)
    lane = Population(ExoFeed(max_bytes=262144, backup_count=0))
    for line in sys.stdin:
        data = json.loads(line)
        roster = {}
        for identity, profile, previous, *features in data['rows']:
            if type(profile) is not int or not 0 <= profile < len(CLASSES):
                raise ValueError('Unknown species')
            cls = CLASSES[profile]
            if (identity in roster or not identity[1:].isdigit()
                    or identity[0] != {'person': 'p', 'animal': 'a', 'group': 'g'}[cls.role]
                    or any(type(n) is not int or abs(n) > 4 for n in features)):
                raise ValueError('Invalid sensory input')
            roster[identity] = (cls, previous, features)
        with redirect_stdout(io.StringIO()):
            result = await lane.decide(roster, data['signals'], step=data.get('step'), reset=data['reset'])
        print(json.dumps(result, separators=(',', ':')), flush=True)


if __name__ == '__main__':
    asyncio.run(serve())
