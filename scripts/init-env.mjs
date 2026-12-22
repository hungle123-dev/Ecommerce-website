import { copyFileSync, constants } from 'node:fs'
for (const app of ['api', 'web']) {
  const target = 'apps/' + app + '/.env'
  try {
    copyFileSync(target + '.example', target, constants.COPYFILE_EXCL)
    console.log('Created ' + target)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
}
