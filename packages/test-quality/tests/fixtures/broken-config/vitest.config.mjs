// A config that throws while loading: `check` must say why the inventory
// failed instead of exiting with nothing on stdout.
throw new Error('broken-config fixture refuses to load')
