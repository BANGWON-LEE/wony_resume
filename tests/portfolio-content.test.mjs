import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'

const sourceRoot = join(process.cwd(), 'src')

function collectSourceFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    const stat = statSync(path)

    if (stat.isDirectory()) {
      return collectSourceFiles(path)
    }

    return /\.(jsx|js|scss|css)$/.test(path) ? [path] : []
  })
}

const sourceText = collectSourceFiles(sourceRoot)
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')

test('portfolio keeps only the selected project content', () => {
  const requiredContent = [
    '스마트 팩토리',
    'myPlan',
    'upbit chart clone',
    '논워터 홈페이지',
    '개발 · 디자인 캔버스 기반 반응형 스타일 설계',
    '1920×1080, 2560×1600',
    'project_media_list',
    'project_media_list_tall',
    'project_media',
    '목적 기반 자동 루트 추천 서비스',
    '업비트 실시간 소켓',
    '전지 공장의 믹싱, 코팅, 프레싱, 슬리팅 공정을 전산화',
    '/assets/my%20plan/myplan0.gif',
    '/assets/my%20plan/myplan1.png',
    '/assets/my%20plan/myplan2.png',
    '/assets/my%20plan/myplan3.png',
  ]
  const removedContent = [
    'my stock chart',
    'RPA',
    '차카다',
    'GMB KOREA',
    'KAKAO Mobility',
    '토토 프로젝트',
    'Study',
    'F-LAB',
    'Frontend 멘토링',
    '실시간 데이터를 지도',
    '프론트엔드 개발자입니다',
    'Stock Chart 01',
    'myPlan 01',
    'Smart Factory 01',
    'Upbit Chart 01',
  ]

  for (const content of requiredContent) {
    assert.match(sourceText, new RegExp(content))
  }

  for (const content of removedContent) {
    assert.doesNotMatch(sourceText, new RegExp(content))
  }
})

test('only projects with local assets render media after the project description', () => {
  const projectFiles = [
    {
      path: join(sourceRoot, 'components/section/MyProjectSection.jsx'),
      bodyClass: 'project_body',
      mediaLabel: '논워터 프로젝트 이미지 영역',
    },
    {
      path: join(sourceRoot, 'components/section/MyProjectSection.jsx'),
      bodyClass: 'project_body',
      mediaLabel: 'myPlan 프로젝트 이미지 영역',
    },
  ]

  for (const project of projectFiles) {
    const text = readFileSync(project.path, 'utf8')
    const bodyIndex = text.indexOf(project.bodyClass)
    const mediaIndex = text.indexOf(project.mediaLabel)

    assert.notEqual(bodyIndex, -1)
    assert.notEqual(mediaIndex, -1)
    assert.ok(
      mediaIndex > bodyIndex,
      `${project.mediaLabel} should appear after ${project.bodyClass}`,
    )
  }

  assert.doesNotMatch(sourceText, /스마트 팩토리 프로젝트 이미지 영역/)
  assert.doesNotMatch(sourceText, /upbit chart clone 프로젝트 이미지 영역/)
})

test('project media lists use flex only for actual image assets', () => {
  const projectFiles = [
    join(sourceRoot, 'components/section/CareerSection.jsx'),
    join(sourceRoot, 'components/section/MyProjectSection.jsx'),
  ]

  const text = projectFiles.map((file) => readFileSync(file, 'utf8')).join('\n')
  const listCount =
    text.match(/className="[^"]*\bproject_media_list\b[^"]*"/g)?.length ?? 0
  const itemCount = text.match(/className="project_media\b[^"]*"/g)?.length ?? 0
  const imageCount = text.match(/<img/g)?.length ?? 0

  assert.equal(listCount, 2)
  assert.equal(itemCount, 7)
  assert.equal(imageCount, 7)
  assert.match(sourceText, /\.project_media_list\s*{[^}]*display:\s*flex/s)
  assert.match(
    sourceText,
    /\.project_media_list_tall\s+\.project_media\s*{[^}]*min-height:\s*\d+px/s,
  )
  assert.match(
    sourceText,
    /@media \(max-width:\s*\$mobile\)\s*{[\s\S]*\.project_media_list_tall\s+\.project_media\s*{[^}]*flex-basis:\s*100%/s,
  )
})

test('A4 print layout keeps project images inside the page flow', () => {
  assert.match(sourceText, /@page\s*{[^}]*size:\s*A4/s)
  assert.match(
    sourceText,
    /@media\s+print\s*{[\s\S]*\.project_media_list_tall\s*{[^}]*display:\s*grid[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/s,
  )
  assert.match(
    sourceText,
    /@media\s+print\s*{[\s\S]*\.project_media\s*{[^}]*break-inside:\s*avoid/s,
  )
  assert.match(
    sourceText,
    /@media\s+print\s*{[\s\S]*\.project_media_list_tall\s+\.project_media\s*{[^}]*min-height:\s*0[^}]*aspect-ratio:\s*830\s*\/\s*1798/s,
  )
})
