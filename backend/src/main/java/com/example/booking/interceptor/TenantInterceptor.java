package com.example.booking.interceptor;

import com.baomidou.mybatisplus.core.toolkit.PluginUtils;
import com.baomidou.mybatisplus.extension.plugins.inner.InnerInterceptor;
import com.example.booking.context.TenantContext;
import lombok.extern.slf4j.Slf4j;
import net.sf.jsqlparser.expression.Expression;
import net.sf.jsqlparser.expression.StringValue;
import net.sf.jsqlparser.expression.operators.conditional.AndExpression;
import net.sf.jsqlparser.expression.operators.relational.EqualsTo;
import net.sf.jsqlparser.parser.CCJSqlParserUtil;
import net.sf.jsqlparser.schema.Column;
import net.sf.jsqlparser.statement.Statement;
import net.sf.jsqlparser.statement.select.PlainSelect;
import net.sf.jsqlparser.statement.select.Select;
import net.sf.jsqlparser.statement.select.SelectBody;
import org.apache.ibatis.executor.Executor;
import org.apache.ibatis.mapping.BoundSql;
import org.apache.ibatis.mapping.MappedStatement;
import org.apache.ibatis.session.ResultHandler;
import org.apache.ibatis.session.RowBounds;

import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;

@Slf4j
public class TenantInterceptor implements InnerInterceptor {

    private static final List<String> IGNORE_TABLES = Arrays.asList("role");

    @Override
    public void beforeQuery(Executor executor, MappedStatement ms, Object parameter, RowBounds rowBounds, ResultHandler resultHandler, BoundSql boundSql) throws SQLException {
        String tenantCode = TenantContext.getTenantCode();
        if (tenantCode == null) {
            return;
        }

        String tableName = getTableName(ms.getId());
        if (tableName == null || tableName.isEmpty() || IGNORE_TABLES.contains(tableName)) {
            return;
        }

        try {
            String sql = boundSql.getSql();
            Statement stmt = CCJSqlParserUtil.parse(sql);
            if (!(stmt instanceof Select)) {
                return;
            }

            Select select = (Select) stmt;
            SelectBody selectBody = select.getSelectBody();
            if (selectBody instanceof PlainSelect) {
                PlainSelect plainSelect = (PlainSelect) selectBody;
                Expression where = plainSelect.getWhere();

                EqualsTo tenantCondition = new EqualsTo();
                tenantCondition.setLeftExpression(new Column(tableName + ".tenant_code"));
                tenantCondition.setRightExpression(new StringValue(tenantCode));

                if (where == null) {
                    plainSelect.setWhere(tenantCondition);
                } else {
                    plainSelect.setWhere(new AndExpression(where, tenantCondition));
                }
                PluginUtils.mpBoundSql(boundSql).sql(plainSelect.toString());
            }
        } catch (Exception e) {
            log.warn("TenantInterceptor: failed to add tenant filter for {}", ms.getId(), e);
        }
    }

    private String getTableName(String msId) {
        try {
            String[] parts = msId.split("\\.");
            if (parts.length > 1) {
                String mapper = parts[parts.length - 2];
                return camelToSnake(mapper.replace("Mapper", ""));
            }
        } catch (Exception e) {
            log.warn("TenantInterceptor: failed to extract table name from {}", msId);
        }
        return "";
    }

    private String camelToSnake(String str) {
        return str.replaceAll("([a-z])([A-Z])", "$1_$2").toLowerCase();
    }
}
