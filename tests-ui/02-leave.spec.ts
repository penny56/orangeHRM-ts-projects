import {test, expect } from '@playwright/test'
import fs from 'fs'

test.beforeEach(async ({ page }, testInfo) => {
    console.log('>>> Str to -------> ', testInfo.title)
});

test.afterEach(async ({ page }, testInfo) => {
    console.log('=== End of =======> ', testInfo.title)
});

test('2.1 apply leaves', async ({ page, browser }) => {
    /* 提交请假申请 - 练习日期选择器（Date Picker），选择跨度 3 天的假期，验证系统自动计算的天数 */

    // -------------- 2.1.1 Admin entitle leave --------------
    /* Admin entitle leave to user-info.json : 'US - Personal' '100 days' */

    /* 0. 拿到新创建的 user-info */
    const jsonStr = fs.readFileSync('./.auth/user-info.json', 'utf8')
    const userInfo = JSON.parse(jsonStr)

    /* admin login temporarily */
    const adminContext = await browser.newContext({ storageState: './.auth/admin-state.json' })
    const adminPage = await adminContext.newPage()

    await adminPage.goto("https://opensource-demo.orangehrmlive.com/web/index.php/leave/viewLeaveList", { waitUntil: "domcontentloaded" })
    await adminPage.waitForSelector('div.oxd-table-filter', { state: 'visible' })
    
    /* 1. 分配假期额度 US - Personal 100*/
    const entitleButton = adminPage.getByText('Entitlements')
    await entitleButton.click()

    const addLink = adminPage.getByText('Add Entitlement')
    await addLink.click()

    // Add to 'Individual Employee', rather than 'Multiple'
    await adminPage.locator('.oxd-radio-wrapper', { hasText: 'Individual Employee' }).locator('.oxd-radio-input').click()

    // fill in employee name, it is a autocomplete-text
    const employeeName = userInfo.lastName + ' ' + userInfo.firstName
    const employeeNameField = adminPage.getByPlaceholder('Type for hints...')
    
    await employeeNameField.fill(employeeName)
    const option = adminPage.getByRole('option', { name: employeeName })
    await option.waitFor()
    await option.click()

    // pick the 'leave type' it is a dropdown list
    const leaveTypeDropdown1 = adminPage.locator('.oxd-input-group', { hasText: 'Leave Type' }).locator('.oxd-select-text')
    await leaveTypeDropdown1.click()
    await adminPage.getByRole('option', {name: 'US - Personal'}).click()

    // pick the '2026-01-01 - 2026-31-12', it is a special dropdown list
    const leavePeriodDropdown = adminPage.locator('.oxd-input-group', { hasText: 'Leave Period' }).locator('.oxd-select-text')
    await leavePeriodDropdown.click()
    await adminPage.getByRole('option', {name: '2026-01-01 - 2026-31-12'}).click()


    // fill the entitlement 100 days
    const entitleField = adminPage.locator('.oxd-input-group', { hasText: 'Entitlement'}).locator('.oxd-input')
    await entitleField.fill('100')

    const saveButton = adminPage.getByRole('button', {name: 'Save'})
    await saveButton.click()

    /* confirm */
    await adminPage.getByRole('button', {name: 'Confirm'}).click()

    // Toast 只要出现过一次就算成功
    await adminPage.waitForSelector('text=Successfully Saved', { timeout: 20000 })
    adminContext.close()

    // --------------- 2.1.2 User apply leave ---------------
    /* User apply leave, : 'US - Personal' '100 days' */
    await page.goto("https://opensource-demo.orangehrmlive.com/web/index.php/leave/viewLeaveList")
    // 这里还是会显示一下 “Credential Required”，但是应该是在自动点击 'apply' 之后，这个提示消失
    
    // 1. click apply
    const applyLink = page.getByRole('link', { name: 'Apply'})
    await applyLink.click()

    // 2. pick the 'leave type' it is a dropdown list
    const leaveTypeDropdown = page.locator('.oxd-input-group', { hasText: 'Leave Type' }).locator('.oxd-select-text')
    await leaveTypeDropdown.click()
    await page.getByRole('option', {name: 'US - Personal'}).click()

    const fromDateInput = page.locator('.oxd-input-group', { hasText: 'From Date' }).locator('input')
    await fromDateInput.fill('2026-01-20')
    await fromDateInput.blur()

    await page.waitForTimeout(15000)
});
