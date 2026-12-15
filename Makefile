.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara594 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara594 demo

grafico:
	./bin/ara594 grafico > assets/grafico.svg

serve:
	./bin/ara594 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara594 grafico > /tmp/ara594-grafico-check.svg
	diff assets/grafico.svg /tmp/ara594-grafico-check.svg
	./bin/ara594 demo > /dev/null
	./bin/ara594 analisar exemplo/familia.json > /dev/null

clean:
	rm -rf node_modules dist
